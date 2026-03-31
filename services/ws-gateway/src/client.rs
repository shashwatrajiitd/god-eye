use std::net::SocketAddr;
use std::sync::Arc;
use std::time::Duration;

use futures_util::{SinkExt, StreamExt};
use tokio::sync::broadcast;
use tokio::time::{interval, timeout};
use tokio_tungstenite::tungstenite::Message;
use tracing::{info, warn};
use uuid::Uuid;

use crate::hub::Hub;
use crate::protocol::{ClientMessage, ServerMessage};

const HEARTBEAT_INTERVAL: Duration = Duration::from_secs(30);
const CLIENT_TIMEOUT: Duration = Duration::from_secs(60);

pub async fn handle_client(
    ws_stream: tokio_tungstenite::WebSocketStream<tokio::net::TcpStream>,
    peer: SocketAddr,
    hub: Arc<Hub>,
) {
    let client_id = Uuid::new_v4().to_string();
    let (mut ws_sink, mut ws_stream_rx) = ws_stream.split();

    // Channel for messages to send to this client
    let (tx, mut rx) = tokio::sync::mpsc::channel::<String>(256);

    // Spawn writer task
    let write_handle = tokio::spawn(async move {
        while let Some(msg) = rx.recv().await {
            if ws_sink.send(Message::Text(msg.into())).await.is_err() {
                break;
            }
        }
    });

    // Heartbeat sender
    let tx_hb = tx.clone();
    let hb_handle = tokio::spawn(async move {
        let mut hb = interval(HEARTBEAT_INTERVAL);
        loop {
            hb.tick().await;
            let pong = serde_json::to_string(&ServerMessage::Pong).unwrap_or_default();
            if tx_hb.send(pong).await.is_err() {
                break;
            }
        }
    });

    // Active subscription forwarders
    let mut sub_handles: Vec<tokio::task::JoinHandle<()>> = Vec::new();

    // Read client messages
    loop {
        let msg = timeout(CLIENT_TIMEOUT, ws_stream_rx.next()).await;

        match msg {
            Ok(Some(Ok(Message::Text(text)))) => {
                match serde_json::from_str::<ClientMessage>(&text) {
                    Ok(ClientMessage::Subscribe { topics }) => {
                        let receivers = hub.subscribe(&client_id, &topics);
                        for (topic, receiver) in receivers {
                            let tx_sub = tx.clone();
                            let handle = tokio::spawn(forward_subscription(topic, receiver, tx_sub));
                            sub_handles.push(handle);
                        }
                    }
                    Ok(ClientMessage::Unsubscribe { topics }) => {
                        hub.unsubscribe(&client_id, &topics);
                    }
                    Ok(ClientMessage::Ping) => {
                        let pong = serde_json::to_string(&ServerMessage::Pong).unwrap_or_default();
                        if tx.send(pong).await.is_err() {
                            break;
                        }
                    }
                    Err(e) => {
                        let err_msg = serde_json::to_string(&ServerMessage::Error {
                            code: "parse_error".to_string(),
                            message: e.to_string(),
                        })
                        .unwrap_or_default();
                        let _ = tx.send(err_msg).await;
                    }
                }
            }
            Ok(Some(Ok(Message::Close(_)))) | Ok(None) => {
                info!(%peer, client = client_id.as_str(), "client disconnected");
                break;
            }
            Err(_) => {
                warn!(%peer, client = client_id.as_str(), "client timed out");
                break;
            }
            _ => {}
        }
    }

    // Cleanup
    hub.remove_client(&client_id);
    hb_handle.abort();
    for h in sub_handles {
        h.abort();
    }
    write_handle.abort();
}

async fn forward_subscription(
    _topic: String,
    mut receiver: broadcast::Receiver<Arc<ServerMessage>>,
    tx: tokio::sync::mpsc::Sender<String>,
) {
    loop {
        match receiver.recv().await {
            Ok(msg) => {
                if let Ok(json) = serde_json::to_string(msg.as_ref()) {
                    if tx.send(json).await.is_err() {
                        break;
                    }
                }
            }
            Err(broadcast::error::RecvError::Lagged(n)) => {
                warn!(lagged = n, "client lagged, skipping messages");
            }
            Err(broadcast::error::RecvError::Closed) => {
                break;
            }
        }
    }
}
