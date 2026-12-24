use serde::Serialize;
use std::time::Duration;
use tokio::process::Command;
use tokio::time::timeout;

#[derive(Serialize)]
pub struct Track {
    id: String,
    title: String,
    artist: String,
    duration: Option<f64>,
}

fn ytdlp_bin() -> String {
    let p = std::env::var("HOME")
        .map(|h| format!("{h}/.local/bin/yt-dlp"))
        .unwrap_or_default();
    if std::path::Path::new(&p).exists() {
        p
    } else {
        "yt-dlp".into()
    }
}

async fn ytdlp(args: &[&str]) -> Result<String, String> {
    let mut cmd = Command::new(ytdlp_bin());
    cmd.args(["--js-runtimes", "node", "--no-warnings", "--socket-timeout", "15"])
        .args(args)
        .kill_on_drop(true);
    let run = cmd.output();
    let out = timeout(Duration::from_secs(40), run)
        .await
        .map_err(|_| "Timed out while finding the song".to_string())?
        .map_err(|e| format!("Could not start yt-dlp: {e}"))?;
    if !out.status.success() {
        let err = String::from_utf8_lossy(&out.stderr);
        let line = err
            .lines()
            .rev()
            .find(|l| l.contains("ERROR"))
            .or_else(|| err.lines().last())
            .unwrap_or("yt-dlp failed");
        return Err(line.trim().to_string());
    }
    Ok(String::from_utf8_lossy(&out.stdout).into())
}

#[tauri::command]
pub async fn search(query: String) -> Result<Vec<Track>, String> {
    let s = ytdlp(&[
        "--flat-playlist",
        "--print",
        "%(id)s\t%(title)s\t%(uploader)s\t%(duration)s",
        &format!("ytsearch10:{query}"),
    ])
    .await?;
    Ok(s.lines()
        .filter_map(|l| {
            let p: Vec<&str> = l.split('\t').collect();
            if p.len() < 4 {
                return None;
            }
            Some(Track {
                id: p[0].into(),
                title: p[1].into(),
                artist: p[2].into(),
                duration: p[3].parse().ok(),
            })
        })
        .collect())
}

#[tauri::command]
pub async fn resolve(id: String) -> Result<String, String> {
    let s = ytdlp(&[
        "-f",
        "bestaudio/best",
        "--no-playlist",
        "-g",
        &format!("https://www.youtube.com/watch?v={id}"),
    ])
    .await?;
    let url = s.lines().map(str::trim).find(|l| l.starts_with("http")).unwrap_or("");
    if url.is_empty() {
        return Err("No audio stream found for this song".into());
    }
    Ok(url.to_string())
}

#[tauri::command]
pub async fn update_ytdlp() -> Result<String, String> {
    let mut cmd = Command::new(ytdlp_bin());
    cmd.arg("-U").kill_on_drop(true);
    let run = cmd.output();
    let out = timeout(Duration::from_secs(90), run)
        .await
        .map_err(|_| "update timed out".to_string())?
        .map_err(|e| e.to_string())?;
    Ok(String::from_utf8_lossy(&out.stdout).lines().last().unwrap_or("").to_string())
}