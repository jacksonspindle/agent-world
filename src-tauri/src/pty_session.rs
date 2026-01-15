use portable_pty::{native_pty_system, CommandBuilder, PtyPair, PtySize};
use std::io::{Read, Write};
use std::sync::Arc;
use std::thread;
use parking_lot::Mutex;
use tauri::{AppHandle, Emitter};

pub struct PtySession {
    #[allow(dead_code)]
    pub id: String,
    pair: PtyPair,
    writer: Arc<Mutex<Box<dyn Write + Send>>>,
    _reader_thread: thread::JoinHandle<()>,
}

impl PtySession {
    pub fn new(
        id: String,
        shell_command: &str,
        cwd: Option<String>,
        app_handle: AppHandle,
    ) -> Result<Self, String> {
        let pty_system = native_pty_system();

        let pair = pty_system
            .openpty(PtySize {
                rows: 24,
                cols: 80,
                pixel_width: 0,
                pixel_height: 0,
            })
            .map_err(|e| format!("Failed to open PTY: {}", e))?;

        let mut cmd = CommandBuilder::new(shell_command);

        // Set working directory
        if let Some(dir) = cwd {
            cmd.cwd(dir);
        } else if let Ok(home) = std::env::var("HOME") {
            cmd.cwd(home);
        }

        // Inherit environment
        for (key, value) in std::env::vars() {
            cmd.env(key, value);
        }

        // Set TERM for proper terminal support
        cmd.env("TERM", "xterm-256color");

        // Spawn the child process
        let _child = pair
            .slave
            .spawn_command(cmd)
            .map_err(|e| format!("Failed to spawn command: {}", e))?;

        // Get reader and writer from master
        let reader = pair
            .master
            .try_clone_reader()
            .map_err(|e| format!("Failed to clone reader: {}", e))?;

        let writer = pair
            .master
            .take_writer()
            .map_err(|e| format!("Failed to take writer: {}", e))?;

        let writer = Arc::new(Mutex::new(writer));

        // Spawn reader thread to stream output to frontend
        let session_id = id.clone();
        let reader_thread = thread::spawn(move || {
            Self::read_loop(reader, session_id, app_handle);
        });

        Ok(Self {
            id,
            pair,
            writer,
            _reader_thread: reader_thread,
        })
    }

    fn read_loop(mut reader: Box<dyn Read + Send>, session_id: String, app_handle: AppHandle) {
        let mut buf = [0u8; 4096];
        let event_name = format!("pty://output/{}", session_id);

        loop {
            match reader.read(&mut buf) {
                Ok(0) => {
                    // EOF - process exited
                    log::info!("PTY session {} ended", session_id);
                    let _ = app_handle.emit(&format!("pty://exit/{}", session_id), ());
                    break;
                }
                Ok(n) => {
                    // Convert to string (lossy for binary data)
                    let data = String::from_utf8_lossy(&buf[..n]).to_string();
                    if let Err(e) = app_handle.emit(&event_name, data) {
                        log::error!("Failed to emit PTY output: {}", e);
                    }
                }
                Err(e) => {
                    log::error!("PTY read error: {}", e);
                    break;
                }
            }
        }
    }

    pub fn write(&self, data: &str) -> Result<(), String> {
        let mut writer = self.writer.lock();
        writer
            .write_all(data.as_bytes())
            .map_err(|e| format!("Write error: {}", e))?;
        writer.flush().map_err(|e| format!("Flush error: {}", e))?;
        Ok(())
    }

    pub fn resize(&self, rows: u16, cols: u16) -> Result<(), String> {
        self.pair
            .master
            .resize(PtySize {
                rows,
                cols,
                pixel_width: 0,
                pixel_height: 0,
            })
            .map_err(|e| format!("Resize error: {}", e))
    }
}
