import assert from "node:assert/strict";
import { test } from "node:test";

const dev = "http://localhost:8080";
const stage = "http://localhost:8081";
const phone = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1";

function login(origin, role, requestOrigin = origin) {
  return fetch(`${origin}/auth/dev-login`, {
    method: "POST",
    redirect: "manual",
    headers: { origin: requestOrigin, "user-agent": phone },
    body: new URLSearchParams({ role }),
  });
}

test("shows developer login on desktop and mobile development pages", async () => {
  for (const [agent, mobile] of [["ANABADA-Local-Integration/1.0", false], [phone, true]]) {
    const response = await fetch(`${dev}/login?dev=1`, { headers: { "user-agent": agent } });
    assert.equal(response.status, 200);
    const markup = await response.text();
    assert.match(markup, /action="\/auth\/dev-login"/u);
    assert.equal(markup.includes('id="mobile-content"'), mobile);
  }
});

test("issues a real session for the synthetic member and blocks the admin page", async () => {
  const response = await login(dev, "member");
  assert.equal(response.status, 303);
  assert.equal(new URL(response.headers.get("location")).pathname, "/settings");
  const [cookie] = response.headers.getSetCookie();
  assert.match(cookie, /^anabada_session=.*HttpOnly/u);
  const headers = { cookie: cookie.split(";")[0], "user-agent": phone };
  const settings = await fetch(`${dev}/settings`, { headers, redirect: "manual" });
  assert.equal(settings.status, 200);
  assert.match(await settings.text(), /데모 회원 01/u);
  const admin = await fetch(`${dev}/admin`, { headers, redirect: "manual" });
  assert.ok([303, 307, 308].includes(admin.status));
  assert.match(admin.headers.get("location"), /admin_required/u);
});

test("issues an administrator session only to the synthetic admin role", async () => {
  const response = await login(dev, "admin");
  assert.equal(response.status, 303);
  assert.equal(new URL(response.headers.get("location")).pathname, "/admin");
  const [cookie] = response.headers.getSetCookie();
  const page = await fetch(`${dev}/admin`, { headers: { cookie: cookie.split(";")[0] }, redirect: "manual" });
  assert.equal(page.status, 200);
  assert.match(await page.text(), /대시보드/u);
});

test("rejects cross-origin and arbitrary role requests without issuing a session", async () => {
  const crossOrigin = await login(dev, "admin", "https://outside.invalid");
  assert.equal(crossOrigin.status, 403);
  assert.deepEqual(crossOrigin.headers.getSetCookie(), []);
  const arbitraryRole = await login(dev, "demo01");
  assert.equal(arbitraryRole.status, 400);
  assert.deepEqual(arbitraryRole.headers.getSetCookie(), []);
});

test("rejects developer authentication and omits its UI in the production build", async () => {
  const response = await login(stage, "admin");
  assert.equal(response.status, 404);
  assert.deepEqual(response.headers.getSetCookie(), []);

  for (const agent of ["ANABADA-Local-Integration/1.0", phone]) {
    const page = await fetch(`${stage}/login?dev=1`, { headers: { "user-agent": agent } });
    const markup = await page.text();
    assert.equal(page.status, 200);
    assert.match(markup, /href="\/auth\/solved-ac"/u);
    assert.doesNotMatch(markup, /action="\/auth\/dev-login"/u);
  }
});
