use std::sync::Arc;

use rdkafka::config::ClientConfig;
use rdkafka::consumer::{Consumer, StreamConsumer};
use rdkafka::Message;
use futures_util::StreamExt;
use tracing::{error, info, warn};

use crate::hub::Hub;
use crate::protocol::ServerMessage;

pub struct KafkaReader {
    brokers: String,
    topic: String,
    hub: Arc<Hub>,
}

impl KafkaReader {
    pub fn new(brokers: &str, topic: &str, hub: Arc<Hub>) -> Self {
        Self {
            brokers: brokers.to_string(),
            topic: topic.to_string(),
            hub,
        }
    }

    pub async fn run(&self) {
        let consumer: StreamConsumer = ClientConfig::new()
            .set("bootstrap.servers", &self.brokers)
            .set("group.id", "ws-gateway")
            .set("auto.offset.reset", "latest")
            .set("enable.auto.commit", "true")
            .create()
            .expect("failed to create kafka consumer");

        consumer
            .subscribe(&[&self.topic])
            .expect("failed to subscribe");

        info!(topic = self.topic.as_str(), "kafka reader started");

        let mut stream = consumer.stream();
        while let Some(result) = stream.next().await {
            match result {
                Ok(msg) => {
                    if let Some(payload) = msg.payload() {
                        self.handle_message(payload);
                    }
                }
                Err(e) => {
                    error!(topic = self.topic.as_str(), error = %e, "kafka error");
                }
            }
        }
    }

    fn handle_message(&self, payload: &[u8]) {
        let value: serde_json::Value = match serde_json::from_slice(payload) {
            Ok(v) => v,
            Err(e) => {
                warn!(topic = self.topic.as_str(), error = %e, "invalid json");
                return;
            }
        };

        // Extract layer from the canonical feature's properties._layer
        let layer = value
            .get("properties")
            .and_then(|p| p.get("_layer"))
            .and_then(|l| l.as_str())
            .unwrap_or("unknown")
            .to_string();

        // Check if this is an alert
        let server_msg = if self.topic == "alerts.all" {
            ServerMessage::Alert { alert: value }
        } else {
            ServerMessage::FeatureUpdate {
                layer,
                data: value,
            }
        };

        self.hub.broadcast(&self.topic, server_msg);
    }
}
