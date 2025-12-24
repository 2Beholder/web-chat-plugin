import { createApp } from "vue";
import Chat from "@/components/Chat.vue";
import ElementPlus from "element-plus";
import "element-plus/dist/index.css";
import { onBackgroundMessage } from "@/utils/api";

export default defineContentScript({
  matches: ["*://*/*"],
  main(ctx) {
    // keep references so we can unmount from messages
    let mountedApp: any = null;
    let mountedContainer: HTMLElement | null = null;
    let mountedToggleBtn: HTMLElement | null = null;
    let bgUnsub: (() => void) | null = null;

    const ui = createIntegratedUi(ctx, {
      position: "inline",
      anchor: "body",
      onMount: (container) => {
        // Create the app and mount it to the UI container
        const app = createApp(Chat);
        // Register ElementPlus so <el-*> components render correctly in content scripts
        app.use(ElementPlus);

        // Make the integration container a floating overlay in the page
        container.style.position = "fixed";
        container.style.top = "20px";
        container.style.right = "20px";
        container.style.width = "360px";
        container.style.maxHeight = "80vh";
        container.style.zIndex = "2147483647";
        container.style.pointerEvents = "auto";

        app.mount(container);

        // create a persistent toggle button that posts a toggle message to the page
        try {
          const btn = document.createElement("button");
          btn.innerText = "🤖";
          btn.style.position = "fixed";
          btn.style.bottom = "20px";
          btn.style.right = "20px";
          btn.style.width = "48px";
          btn.style.height = "48px";
          btn.style.borderRadius = "24px";
          btn.style.background = "#409EFF";
          btn.style.color = "#fff";
          btn.style.zIndex = "2147483646";
          btn.style.cursor = "pointer";
          btn.style.boxShadow = "0 2px 8px rgba(0,0,0,0.15)";
          btn.style.border = "none";
          btn.style.display = "flex";
          btn.style.alignItems = "center";
          btn.style.justifyContent = "center";
          btn.style.fontSize = "24px";
          btn.addEventListener("click", () =>
            window.postMessage({ type: "WXT_CHAT_TOGGLE" }, "*")
          );
          document.body.appendChild(btn);
          mountedToggleBtn = btn;
        } catch (err) {
          // ignore toggle creation errors
        }

        // save refs for later unmount
        mountedApp = app;
        mountedContainer = container;

        // subscribe background messages and forward to page context
        try {
          bgUnsub = onBackgroundMessage((msg) => {
            try {
              window.postMessage(msg, "*");
            } catch (e) {
              // ignore
            }
          });
        } catch (e) {
          // ignore
        }

        return app;
      },
      onRemove: (app) => {
        // Unmount the app when the UI is removed
        if (app) {
          app.unmount();
        }
        // remove toggle button if exists
        try {
          if (mountedToggleBtn) {
            mountedToggleBtn.onclick = null;
            if (mountedToggleBtn.parentNode)
              mountedToggleBtn.parentNode.removeChild(mountedToggleBtn);
          }
        } catch (err) {
          // ignore
        }
        mountedToggleBtn = null;
        // unsubscribe background forwarding
        try {
          if (bgUnsub) bgUnsub();
        } catch (e) {
          // ignore
        }
      },
    });

    // add a simple message listener to allow the component to request closing
    function onMessage(e: MessageEvent) {
      if (!e?.data) return;
      const d = e.data;
      if (d && d.type === "WXT_CHAT_CLOSE") {
        try {
          if (mountedApp) mountedApp.unmount();
        } catch (err) {
          // ignore
        }
        try {
          if (mountedContainer && mountedContainer.parentNode)
            mountedContainer.parentNode.removeChild(mountedContainer);
        } catch (err) {
          // ignore
        }
        // remove toggle button as well
        try {
          if (mountedToggleBtn) {
            mountedToggleBtn.onclick = null;
            if (mountedToggleBtn.parentNode)
              mountedToggleBtn.parentNode.removeChild(mountedToggleBtn);
          }
        } catch (err) {
          // ignore
        }
        mountedToggleBtn = null;
        window.removeEventListener("message", onMessage);
      }
    }

    window.addEventListener("message", onMessage);

    // Call mount to add the UI to the DOM
    ui.mount();
  },
});
