use reqwest::Client;
use serde::Serialize;
use serde_json::{Value, json};
use std::collections::HashSet;

const ALBUMS: &str = "EgWKAQIYAWoKEAkQBRAKEAMQBA%3D%3D";
const ARTISTS: &str = "EgWKAQIgAWoKEAkQBRAKEAMQBA%3D%3D";

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Release {
    browse_id: String,
    title: String,
    artist: String,
    kind: String,
    cover: Option<String>,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Artist {
    browse_id: String,
    name: String,
    subtitle: String,
    cover: Option<String>,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Song {
    id: String,
    title: String,
    artist: String,
    album: Option<String>,
    duration: Option<u32>,
    cover: Option<String>,
    artist_id: Option<String>,
    album_id: Option<String>,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ArtistPage {
    name: String,
    cover: Option<String>,
    songs: Vec<Song>,
    more_songs: Option<String>,
    albums: Vec<Release>,
    singles: Vec<Release>,
}

async fn call(path: &str, mut body: Value) -> Result<Value, String> {
    body["context"] = json!({
        "client": {"clientName": "WEB_REMIX", "clientVersion": "1.20251110.03.00", "hl": "en", "gl": "IN"}
    });
    Client::new()
        .post(format!(
            "https://music.youtube.com/youtubei/v1/{path}?prettyPrint=false"
        ))
        .header("Origin", "https://music.youtube.com")
        .header(
            "User-Agent",
            "Mozilla/5.0 (X11; Linux x86_64; rv:128.0) Gecko/20100101 Firefox/128.0",
        )
        .json(&body)
        .send()
        .await
        .map_err(|e| e.to_string())?
        .error_for_status()
        .map_err(|e| e.to_string())?
        .json()
        .await
        .map_err(|e| e.to_string())
}

fn walk<'a>(v: &'a Value, key: &str, out: &mut Vec<&'a Value>) {
    match v {
        Value::Object(m) => {
            for (k, x) in m {
                if k == key {
                    out.push(x);
                } else {
                    walk(x, key, out);
                }
            }
        }
        Value::Array(a) => a.iter().for_each(|x| walk(x, key, out)),
        _ => {}
    }
}

fn runs(v: &Value) -> String {
    v.as_array()
        .map(|r| {
            r.iter()
                .filter_map(|x| x["text"].as_str())
                .collect::<String>()
        })
        .unwrap_or_default()
}

fn col_runs<'a>(it: &'a Value, i: usize) -> &'a [Value] {
    it.pointer(&format!(
        "/flexColumns/{i}/musicResponsiveListItemFlexColumnRenderer/text/runs"
    ))
    .and_then(|r| r.as_array())
    .map(|a| a.as_slice())
    .unwrap_or(&[])
}

fn col(it: &Value, i: usize) -> String {
    col_runs(it, i)
        .iter()
        .filter_map(|x| x["text"].as_str())
        .collect::<String>()
}

fn run_id(runs: &[Value], prefix: &str) -> Option<(String, String)> {
    runs.iter().find_map(|r| {
        let id = r
            .pointer("/navigationEndpoint/browseEndpoint/browseId")?
            .as_str()?;
        if id.starts_with(prefix) {
            Some((r["text"].as_str().unwrap_or("").to_string(), id.to_string()))
        } else {
            None
        }
    })
}

fn item_id(it: &Value) -> Option<String> {
    it.pointer("/navigationEndpoint/browseEndpoint/browseId")
        .and_then(|x| x.as_str())
        .or_else(|| {
            it.pointer(
                "/flexColumns/0/musicResponsiveListItemFlexColumnRenderer/text/runs/0/navigationEndpoint/browseEndpoint/browseId",
            )
            .and_then(|x| x.as_str())
        })
        .map(|s| s.to_string())
}

fn big(u: &str) -> String {
    if u.contains("googleusercontent.com") || u.contains("ggpht.com") {
        if let Some(i) = u.rfind('=') {
            return format!("{}=w400-h400-l90-rj", &u[..i]);
        }
    }
    u.to_string()
}

fn cover_of(v: &Value) -> Option<String> {
    v.pointer("/thumbnail/musicThumbnailRenderer/thumbnail/thumbnails")
        .or_else(|| v.pointer("/thumbnailRenderer/musicThumbnailRenderer/thumbnail/thumbnails"))
        .and_then(|t| t.as_array())
        .and_then(|t| t.last())
        .and_then(|t| t["url"].as_str())
        .map(big)
}

fn secs(s: &str) -> Option<u32> {
    let mut t = 0;
    for p in s.split(':') {
        t = t * 60 + p.trim().parse::<u32>().ok()?;
    }
    Some(t)
}

#[tauri::command]
pub async fn search_albums(query: String) -> Result<Vec<Release>, String> {
    let res = call("search", json!({"query": query, "params": ALBUMS})).await?;
    let mut rows = Vec::new();
    walk(&res, "musicResponsiveListItemRenderer", &mut rows);
    let mut seen = HashSet::new();
    let mut out = Vec::new();
    for it in rows {
        let id = match item_id(it) {
            Some(i) if i.starts_with("MPRE") => i,
            _ => continue,
        };
        if !seen.insert(id.clone()) {
            continue;
        }
        let title = col(it, 0);
        if title.is_empty() {
            continue;
        }
        let meta = col(it, 1);
        let parts: Vec<&str> = meta.split(" • ").collect();
        let kind = parts.first().copied().unwrap_or("Album").to_string();
        let year = parts
            .last()
            .filter(|p| p.len() == 4 && p.chars().all(|c| c.is_ascii_digit()))
            .map(|p| p.to_string());
        let end = if year.is_some() {
            parts.len() - 1
        } else {
            parts.len()
        };
        let artist = if end > 1 {
            parts[1..end].join(" • ")
        } else {
            String::new()
        };
        out.push(Release {
            browse_id: id,
            title,
            artist,
            kind: match year {
                Some(y) => format!("{kind} · {y}"),
                None => kind,
            },
            cover: cover_of(it),
        });
        if out.len() >= 24 {
            break;
        }
    }
    Ok(out)
}

#[tauri::command]
pub async fn search_artists(query: String) -> Result<Vec<Artist>, String> {
    let res = call("search", json!({"query": query, "params": ARTISTS})).await?;
    let mut rows = Vec::new();
    walk(&res, "musicResponsiveListItemRenderer", &mut rows);
    let mut seen = HashSet::new();
    let mut out = Vec::new();
    for it in rows {
        let id = match item_id(it) {
            Some(i) if i.starts_with("UC") => i,
            _ => continue,
        };
        if !seen.insert(id.clone()) {
            continue;
        }
        let name = col(it, 0);
        if name.is_empty() {
            continue;
        }
        let meta = col(it, 1);
        let subtitle = meta.split(" • ").skip(1).collect::<Vec<_>>().join(" • ");
        out.push(Artist {
            browse_id: id,
            name,
            subtitle,
            cover: cover_of(it),
        });
        if out.len() >= 24 {
            break;
        }
    }
    Ok(out)
}

fn song_row(it: &Value, artist_id: Option<&str>) -> Option<Song> {
    let id = it
        .pointer("/playlistItemData/videoId")?
        .as_str()?
        .to_string();
    let title = col(it, 0);
    if title.is_empty() {
        return None;
    }
    let artist = col(it, 1).split(" • ").next().unwrap_or("").to_string();
    let mut album = None;
    let mut album_id = None;
    for i in 0..4 {
        if let Some((t, id)) = run_id(col_runs(it, i), "MPRE") {
            album = Some(t);
            album_id = Some(id);
            break;
        }
    }
    let artist_id = run_id(col_runs(it, 1), "UC")
        .map(|(_, id)| id)
        .or_else(|| artist_id.map(|s| s.to_string()));
    let duration = it
        .pointer("/fixedColumns/0/musicResponsiveListItemFixedColumnRenderer/text/runs/0/text")
        .and_then(|x| x.as_str())
        .and_then(secs);
    Some(Song {
        id,
        title,
        artist,
        album,
        duration,
        cover: cover_of(it),
        artist_id,
        album_id,
    })
}

#[tauri::command]
pub async fn artist_page(browse_id: String) -> Result<ArtistPage, String> {
    let res = call("browse", json!({"browseId": browse_id})).await?;

    let mut hdr = Vec::new();
    walk(&res, "musicImmersiveHeaderRenderer", &mut hdr);
    if hdr.is_empty() {
        walk(&res, "musicVisualHeaderRenderer", &mut hdr);
    }
    let (mut name, cover) = match hdr.first() {
        Some(h) => (runs(&h["title"]["runs"]), cover_of(h)),
        None => (String::new(), None),
    };
    if name.is_empty() {
        name = "Artist".to_string();
    }

    let mut shelves = Vec::new();
    walk(&res, "musicShelfRenderer", &mut shelves);
    let mut songs = Vec::new();
    let mut more_songs = None;
    for s in shelves {
        let t = runs(&s["title"]["runs"]).to_lowercase();
        if !t.contains("song") {
            continue;
        }
        let mut rows = Vec::new();
        walk(s, "musicResponsiveListItemRenderer", &mut rows);
        for it in rows {
            if let Some(x) = song_row(it, Some(&browse_id)) {
                songs.push(x);
            }
        }
        more_songs = s
            .pointer("/bottomEndpoint/browseEndpoint/browseId")
            .and_then(|x| x.as_str())
            .map(|x| x.to_string());
        break;
    }

    let mut cars = Vec::new();
    walk(&res, "musicCarouselShelfRenderer", &mut cars);
    let mut albums = Vec::new();
    let mut singles = Vec::new();
    for c in cars {
        let title = runs(&c["header"]["musicCarouselShelfBasicHeaderRenderer"]["title"]["runs"])
            .to_lowercase();
        let target = if title == "albums" {
            &mut albums
        } else if title.starts_with("singles") {
            &mut singles
        } else {
            continue;
        };
        for it in c["contents"].as_array().into_iter().flatten() {
            let t = match it.get("musicTwoRowItemRenderer") {
                Some(t) => t,
                None => continue,
            };
            let id = match t
                .pointer("/navigationEndpoint/browseEndpoint/browseId")
                .and_then(|x| x.as_str())
            {
                Some(x) if x.starts_with("MPRE") => x.to_string(),
                _ => continue,
            };
            let sub = runs(&t["subtitle"]["runs"]);
            let kind = if sub.is_empty() {
                "Album".to_string()
            } else if sub.chars().all(|c| c.is_ascii_digit()) {
                format!("Album · {sub}")
            } else {
                sub.replace(" • ", " · ")
            };
            target.push(Release {
                browse_id: id,
                title: runs(&t["title"]["runs"]),
                artist: name.clone(),
                kind,
                cover: cover_of(t),
            });
        }
    }

    Ok(ArtistPage {
        name,
        cover,
        songs,
        more_songs,
        albums,
        singles,
    })
}

#[tauri::command]
pub async fn playlist_songs(browse_id: String) -> Result<Vec<Song>, String> {
    let res = call("browse", json!({"browseId": browse_id})).await?;
    let mut rows = Vec::new();
    walk(&res, "musicResponsiveListItemRenderer", &mut rows);
    let mut seen = HashSet::new();
    let mut out = Vec::new();
    for it in rows {
        if let Some(s) = song_row(it, None) {
            if seen.insert(s.id.clone()) {
                out.push(s);
            }
        }
        if out.len() >= 200 {
            break;
        }
    }
    Ok(out)
}
