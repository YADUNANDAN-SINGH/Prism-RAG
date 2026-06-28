mod containers;

#[tokio::main]
async fn main() {
    containers::server::request::start_server().await;
}
