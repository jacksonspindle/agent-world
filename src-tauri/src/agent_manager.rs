use crate::pty_session::PtySession;
use parking_lot::Mutex;
use std::collections::HashMap;
use std::sync::Arc;
use tauri::AppHandle;
use uuid::Uuid;

pub struct AgentManager {
    sessions: Arc<Mutex<HashMap<String, PtySession>>>,
}

impl AgentManager {
    pub fn new() -> Self {
        Self {
            sessions: Arc::new(Mutex::new(HashMap::new())),
        }
    }

    pub fn create_session(
        &self,
        shell_command: &str,
        cwd: Option<String>,
        app_handle: AppHandle,
    ) -> Result<String, String> {
        let id = Uuid::new_v4().to_string();

        let session = PtySession::new(id.clone(), shell_command, cwd, app_handle)?;

        self.sessions.lock().insert(id.clone(), session);

        log::info!("Created PTY session: {} with command: {}", id, shell_command);

        Ok(id)
    }

    pub fn write_to_session(&self, agent_id: &str, data: &str) -> Result<(), String> {
        let sessions = self.sessions.lock();
        let session = sessions
            .get(agent_id)
            .ok_or_else(|| format!("Session {} not found", agent_id))?;
        session.write(data)
    }

    pub fn resize_session(&self, agent_id: &str, rows: u16, cols: u16) -> Result<(), String> {
        let sessions = self.sessions.lock();
        let session = sessions
            .get(agent_id)
            .ok_or_else(|| format!("Session {} not found", agent_id))?;
        session.resize(rows, cols)
    }

    pub fn destroy_session(&self, agent_id: &str) -> Result<(), String> {
        let mut sessions = self.sessions.lock();
        if sessions.remove(agent_id).is_some() {
            log::info!("Destroyed PTY session: {}", agent_id);
            Ok(())
        } else {
            Err(format!("Session {} not found", agent_id))
        }
    }

    pub fn destroy_all(&self) {
        let mut sessions = self.sessions.lock();
        let count = sessions.len();
        sessions.clear();
        log::info!("Destroyed {} PTY sessions", count);
    }
}

impl Default for AgentManager {
    fn default() -> Self {
        Self::new()
    }
}
