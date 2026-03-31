mod client;
mod hub;
mod kafka_reader;
mod protocol;

use std::env;
use std::net::SocketAddr;
use std::sync::Arc;

use tokio::net::TcpListener;
use tokio_tungstenite::accept_async;
use tracing::{info, warn};
use tracing_subscriber::EnvFilter;

use hub::Hub;
use kafka_reader::KafkaReader;

#[tokio::main]
async fn main() {
    tracing_subscriber::fmt()
        .with_env_filter(EnvFilter::from_default_env().add_directive("ws_gateway=info".parse().unwrap()))
        .init();

    let port = env::var("PORT").unwrap_or_else(|_| "4001".to_string());
    let kafka_brokers = env::var("KAFKA_BROKERS").unwrap_or_else(|_| "localhost:9092".to_string());
    let kafka_topics = env::var("KAFKA_TOPICS").unwrap_or_else(|_| {
        "raw.flights.positions,raw.earthquakes.events,raw.disasters.events,raw.aqi.sensors,raw.weather.forecast,raw.fires.active,raw.disease.outbreaks,alerts.all".to_string()
    });

    let hub = Arc::new(Hub::new());

    // Start Kafka readers for each topic
    let topics: Vec<String> = kafka_topics.split(',').map(|s| s.trim().to_string()).collect();
    for topic in &topics {
        let reader = KafkaReader::new(&kafka_brokers, topic, hub.clone());
        tokio::spawn(async move {
            reader.run().await;
        });
    }

    let addr: SocketAddr = format!("0.0.0.0:{}", port).parse().expect("invalid address");
    let listener = TcpListener::bind(&addr).await.expect("failed to bind");
    info!("ws-gateway listening on ws://{}", addr);

    while let Ok((stream, peer)) = listener.accept().await {
        let hub = hub.clone();
        tokio::spawn(async move {
            match accept_async(stream).await {
                Ok(ws_stream) => {
                    info!(%peer, "client connected");
                    client::handle_client(ws_stream, peer, hub).await;
                }
                Err(e) => {
                    warn!(%peer, error = %e, "websocket handshake failed");
                }
            }
        });
    }
}
