function doPost(e) {
  const reply = text => ContentService.createTextOutput(text);
  try {
    const data = e.postData;
    if (!data || data.type !== "application/json" || data.contents.length > 240) return reply("denied");
    const { at, id, signature } = JSON.parse(data.contents);
    if (!Number.isSafeInteger(at) || Math.abs(Date.now() - at) > 60000 ||
        !/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(id) ||
        !/^[A-Za-z0-9+/]{43}=$/.test(signature)) return reply("denied");
    const props = PropertiesService.getScriptProperties();
    const key = props.getProperty("MAIL_SECRET");
    const recipient = props.getProperty("NOTIFICATION_RECIPIENT");
    if (!/^[a-f0-9]{64}$/.test(key) || recipient !== "suruchii.cse@gmail.com") return reply("denied");
    const sign = value => Utilities.computeHmacSha256Signature(value, key);
    const expected = Utilities.base64Encode(sign("resume.v1|" + at + "|" + id));
    const a = sign("check|" + expected), b = sign("check|" + signature);
    let diff = 0;
    for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
    if (diff) return reply("denied");

    const lock = LockService.getScriptLock();
    if (!lock.tryLock(2000)) return reply("busy");
    try {
      const now = Date.now();
      const recent = JSON.parse(props.getProperty("reservations") || "[]")
        .filter(row => now - row.time < 86400000);
      if (Math.abs(now - at) > 60000 || recent.length >= 20 || recent.some(row => row.id === id))
        return reply("denied");
      props.setProperty("reservations", JSON.stringify(recent.concat({id, time: now})));
    } finally {
      lock.releaseLock();
    }
    const format = pattern => Utilities.formatDate(new Date(at), "Asia/Kolkata", pattern);
    MailApp.sendEmail(recipient, "Portfolio Notification | Resume Download Requested",
      `Hello Suruchi,

A visitor has initiated a resume download through your portfolio website.

Date: ${format("dd MMMM yyyy")}
Time: ${format("hh:mm:ss a")} IST
File: Suruchi_Resume.pdf
Source: Portfolio Website
Event ID: ${id}

This is an automated portfolio notification.`);
    return reply("sent:" + id);
  } catch {
    return reply("failed");
  }
}
