import { reactive } from 'vue';

export const session = reactive({ token: '', user: null });
export function signIn(data) { session.token = data.token; session.user = data.user; }
export function signOut() { session.token = ''; session.user = null; }
export async function api(path, options = {}) {
  
  let response;

  try{ 
    response = await fetch(`/api${path}`, { ...options, headers: { 'Content-Type': 'application/json', ...(session.token ? { Authorization: `Bearer ${session.token}` } : {}), ...options.headers } }); 
  }

  catch{ 
    throw new Error('A szerver nem érhető el. Próbáld újra később.'); 
  }

  const data = await response.json().catch(() => ({}));

  if(!response.ok) { 
    if (response.status === 401) signOut(); throw new Error(data.error || data.message || 'A művelet nem sikerült.'); 
  }

  return data;
}
