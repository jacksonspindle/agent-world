mod agent_manager;
mod pty_session;

use agent_manager::AgentManager;
use std::process::Command;
use std::sync::OnceLock;
use tauri::AppHandle;

static AGENT_MANAGER: OnceLock<AgentManager> = OnceLock::new();

fn get_manager() -> &'static AgentManager {
    AGENT_MANAGER.get_or_init(AgentManager::new)
}

/// Check if a command exists in PATH
fn command_exists(cmd: &str) -> bool {
    Command::new("which")
        .arg(cmd)
        .output()
        .map(|o| o.status.success())
        .unwrap_or(false)
}

/// Get the best available shell command
fn get_shell_command(requested: Option<&str>) -> String {
    if let Some(cmd) = requested {
        if command_exists(cmd) {
            return cmd.to_string();
        }
    }

    // Try claude first, fall back to bash
    if command_exists("claude") {
        "claude".to_string()
    } else {
        "bash".to_string()
    }
}

#[tauri::command]
fn pty_create(
    shell_command: Option<String>,
    cwd: Option<String>,
    app_handle: AppHandle,
) -> Result<String, String> {
    let cmd = get_shell_command(shell_command.as_deref());
    get_manager().create_session(&cmd, cwd, app_handle)
}

#[tauri::command]
fn pty_write(agent_id: String, data: String) -> Result<(), String> {
    get_manager().write_to_session(&agent_id, &data)
}

#[tauri::command]
fn pty_resize(agent_id: String, rows: u16, cols: u16) -> Result<(), String> {
    get_manager().resize_session(&agent_id, rows, cols)
}

#[tauri::command]
fn pty_destroy(agent_id: String) -> Result<(), String> {
    get_manager().destroy_session(&agent_id)
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    env_logger::Builder::from_env(env_logger::Env::default().default_filter_or("info")).init();

    tauri::Builder::default()
        .plugin(tauri_plugin_shell::init())
        .invoke_handler(tauri::generate_handler![
            pty_create,
            pty_write,
            pty_resize,
            pty_destroy,
        ])
        .on_window_event(|_window, event| {
            if let tauri::WindowEvent::CloseRequested { .. } = event {
                log::info!("Window closing, cleaning up PTY sessions...");
                get_manager().destroy_all();
            }
        })
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
