const tabState = {};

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
    await new Promise((r) => setTimeout(r, 120));
    res = await browser.tabs.sendMessage(tab.id, { action: "toggle" });
  }
  const active = res && res.active;
  tabState[tab.id] = active;
  setIcon(tab.id, active);
}

browser.runtime.onMessage.addListener((msg, sender) => {
  if (msg.action === "stateChange" && sender.tab) {
    tabState[sender.tab.id] = msg.active;
    setIcon(sender.tab.id, msg.active);
  }
});

browser.tabs.onRemoved.addListener((tabId) => {
  delete tabState[tabId];
});

function setIcon(tabId, active) {
  browser.action.setIcon({
    tabId,
    path: { 48: active ? "icons/icon48-on.png" : "icons/icon48-off.png" },
  });
  browser.action.setTitle({
    tabId,
    title: active
      ? "Sticky Page Draw – Active (click to stop)"
      : "Sticky Page Draw – Click to draw",
  });
}
