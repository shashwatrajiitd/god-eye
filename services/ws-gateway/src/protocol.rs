use serde::{Deserialize, Serialize};

/// Client → Server messages
#[derive(Debug, Deserialize)]
#[serde(tag = "type", rename_all = "snake_case")]
pub enum ClientMessage {
    Subscribe { topics: Vec<String> },
    Unsubscribe { topics: Vec<String> },
    Ping,
}

/// Server → Client messages
#[derive(Debug, Serialize, Clone)]
#[serde(tag = "type", rename_all = "snake_case")]
pub enum ServerMessage {
    FeatureUpdate {
        layer: String,
        data: serde_json::Value,
    },
    FeatureBatch {
        layer: String,
        data: serde_json::Value,
    },
    Alert {
        alert: serde_json::Value,
    },
    Pong,
    Error {
        code: String,
        message: String,
    },
}
