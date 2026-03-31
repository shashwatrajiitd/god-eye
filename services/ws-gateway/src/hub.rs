use std::collections::HashSet;
use std::sync::Arc;

use dashmap::DashMap;
use tokio::sync::broadcast;
use tracing::debug;

use crate::protocol::ServerMessage;

const CHANNEL_CAPACITY: usize = 1024;

/// Hub manages per-topic broadcast channels and client subscriptions.
pub struct Hub {
    /// topic → broadcast sender
    channels: DashMap<String, broadcast::Sender<Arc<ServerMessage>>>,
    /// client_id → set of subscribed topics
    subscriptions: DashMap<String, HashSet<String>>,
}

impl Hub {
    pub fn new() -> Self {
        Self {
            channels: DashMap::new(),
            subscriptions: DashMap::new(),
        }
    }

    /// Get or create a broadcast channel for a topic.
    pub fn get_sender(&self, topic: &str) -> broadcast::Sender<Arc<ServerMessage>> {
        self.channels
            .entry(topic.to_string())
            .or_insert_with(|| broadcast::channel(CHANNEL_CAPACITY).0)
            .clone()
    }

    /// Subscribe a client to a set of topics. Returns receivers.
    pub fn subscribe(
        &self,
        client_id: &str,
        topics: &[String],
    ) -> Vec<(String, broadcast::Receiver<Arc<ServerMessage>>)> {
        let mut subs = self
            .subscriptions
            .entry(client_id.to_string())
            .or_insert_with(HashSet::new);

        let mut receivers = Vec::new();
        for topic in topics {
            if subs.insert(topic.clone()) {
                let sender = self.get_sender(topic);
                receivers.push((topic.clone(), sender.subscribe()));
                debug!(client = client_id, topic = topic.as_str(), "subscribed");
            }
        }
        receivers
    }

    /// Unsubscribe a client from topics.
    pub fn unsubscribe(&self, client_id: &str, topics: &[String]) {
        if let Some(mut subs) = self.subscriptions.get_mut(client_id) {
            for topic in topics {
                subs.remove(topic);
                debug!(client = client_id, topic = topic.as_str(), "unsubscribed");
            }
        }
    }

    /// Remove all subscriptions for a client.
    pub fn remove_client(&self, client_id: &str) {
        self.subscriptions.remove(client_id);
        debug!(client = client_id, "client removed");
    }

    /// Broadcast a message to all subscribers of a topic.
    pub fn broadcast(&self, topic: &str, msg: ServerMessage) {
        let sender = self.get_sender(topic);
        let msg = Arc::new(msg);
        // Ignore send errors (no receivers)
        let _ = sender.send(msg);
    }
}
