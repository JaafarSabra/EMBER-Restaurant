export async function api(path, method = "GET", data) {
  const token = sessionStorage.getItem("ember-token");
  const response = await fetch(API_BASE + "/api/" + path, {
    method,
    headers: {
      ...(token && { Authorization: "Bearer " + token }),
      ...(data && { "Content-Type": "application/json" }),
    },
    body: JSON.stringify(data),
  });
  const result = await response.json();
  if (!response.ok) {
    if (response.status === 401) sessionStorage.removeItem("ember-token");
    throw Error(result.error);
  }
  return result;
}
