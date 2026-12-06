browser.action.onClicked.addListener(async (tab) => {
  try {
    await toggleDrawing(tab);
  } catch (e) {
    console.error("[Sticky Page Draw]", e);
  }
});

async function toggleDrawing(tab) {
  let res;
  try {
    res = await browser.tabs.sendMessage(tab.id, { action: "toggle" });
  } catch (e) {
    await browser.scripting.executeScript({
      target: { tabId: tab.id },
      files: ["content.js"],
    });
    res = await browser.tabs.sendMessage(tab.id, { action: "toggle" });
  }
  const active = Boolean(res && res.active);
  setIcon(tab.id, active);
}

browser.runtime.onMessage.addListener((msg, sender) => {
  if (msg.action === "stateChange" && sender.tab) {
    setIcon(sender.tab.id, Boolean(msg.active));
  }
});

function setIcon(tabId, active) {
  browser.action
    .setIcon({
      tabId,
      path: {
        48: active ? "icons/icon48-on.png" : "icons/icon48-off.png",
        96: active ? "icons/icon96-on.png" : "icons/icon96-off.png",
      },
    })
    .catch(() => {});
  browser.action
    .setTitle({
      tabId,
      title: active
        ? "Sticky Page Draw – Active (click to stop)"
        : "Sticky Page Draw – Click to draw",
    })
    .catch(() => {});
}
