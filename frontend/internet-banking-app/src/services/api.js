export async function apiRequest(path, { token, ...options } = {}) {
  const headers = {
    Accept: 'application/json',
    ...(options.body ? { 'Content-Type': 'application/json' } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {})
  };

  let response;
  try {
    response = await fetch(path, { ...options, headers });
  } catch {
    throw new Error('No fue posible conectar con la API. Comprueba que el backend esté ejecutándose.');
  }

  const data = response.status === 204
    ? null
    : await response.json().catch(() => null);

  if (!response.ok) {
    if (response.status === 401) {
      throw new Error('La sesión expiró o las credenciales no son válidas.');
    }
    throw new Error(data?.mensaje || data?.title || `Error HTTP ${response.status}`);
  }

  return data;
}
