export function clearGoogleTranslateCookie() {
  const expired = "googtrans=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;";
  document.cookie = expired;
  document.cookie = `${expired} domain=${window.location.hostname}`;
  document.cookie = `${expired} domain=.${window.location.hostname}`;
}
