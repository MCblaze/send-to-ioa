const ISSUE_ENDPOINT = "https://github.com/MCblaze/AI-Organise-Assistant/issues/new";

function extractHttpUrl(...values) {
  for (const raw of values) {
    const match = String(raw ?? "").match(/https?:\/\/[^\s<>"']+/i);
    if (!match) continue;
    try {
      const parsed = new URL(match[0]);
      if (parsed.protocol === "https:" || parsed.protocol === "http:") return parsed.href;
    } catch {}
  }
  return "";
}

function currentSharedUrl() {
  const params = new URLSearchParams(location.search);
  return extractHttpUrl(params.get("url"), params.get("text"), params.get("title"));
}

function setSourceSummary(url) {
  const empty = document.querySelector(".empty");
  const source = document.querySelector(".source");
  const hostname = document.querySelector("#source-hostname");
  if (!url) {
    empty.hidden = false;
    source.hidden = true;
    return;
  }
  empty.hidden = true;
  source.hidden = false;
  hostname.textContent = new URL(url).hostname.replace(/^www\./, "");
}

function issueBody(url, note, targetProject, reviewChannel) {
  return [
    "## Mobile research lead",
    "",
    `- **Original URL:** ${url}`,
    `- **Captured at:** ${new Date().toISOString()}`,
    `- **Target project:** ${targetProject || "unknown"}`,
    `- **Review scope:** ${reviewChannel ? "Shared link plus up to 20 recent publicly accessible posts from the same creator" : "Shared link only"}`,
    "- **Source:** Android share target",
    "- **Status:** NEW",
    "",
    "## Owner note",
    "",
    note || "No note supplied.",
    "",
    "## IOA review",
    "",
    "Treat this item as a lead. Locate the original repository, paper, release note, or official documentation before making a recommendation."
  ].join("\n");
}

if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("/send-to-ioa/service-worker.js").catch(() => {});
}

const form = document.querySelector("#capture-form");
const urlInput = document.querySelector("#url");
const noteInput = document.querySelector("#note");
const projectInput = document.querySelector("#target-project");
const reviewChannelInput = document.querySelector("#review-channel");
const message = document.querySelector("#message");

urlInput.value = currentSharedUrl();
setSourceSummary(urlInput.value);
urlInput.addEventListener("input", () => setSourceSummary(extractHttpUrl(urlInput.value)));

form.addEventListener("submit", (event) => {
  event.preventDefault();
  message.classList.remove("visible");
  const url = extractHttpUrl(urlInput.value);
  if (!url) {
    message.textContent = "Enter a valid http or https link.";
    message.classList.add("visible");
    urlInput.focus();
    return;
  }
  const hostname = new URL(url).hostname.replace(/^www\./, "");
  const issue = new URL(ISSUE_ENDPOINT);
  issue.searchParams.set("title", `[Mobile lead] ${hostname}`);
  issue.searchParams.set("body", issueBody(url, noteInput.value.trim(), projectInput.value.trim(), reviewChannelInput.checked));
  issue.searchParams.set("labels", "inbox/mobile,status/new");
  location.assign(issue.href);
});
