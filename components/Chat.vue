<template>
  <div v-if="visible" class="chat-container" :class="{ minimized }">
    <div class="panel-header">
      <div class="title">聊天</div>
      <div class="actions">
        <button class="min-btn" @click="minimized = !minimized">
          {{ minimized ? "展开" : "隐藏" }}
        </button>
        <button class="close-btn" @click="close">×</button>
      </div>
    </div>

    <div v-show="!minimized" class="panel-body">
      <!-- 气泡消息列表 -->
      <BubbleList
        ref="bubbleListRef"
        :list="bubbleList"
        max-height="400px"
        :alwaysShowScrollbar="true"
      >
        <!-- 可以插槽自定义内容（头像/头部/footer 如需） -->
      </BubbleList>

      <!-- 底部输入框 -->
      <div class="input-area">
        <el-input
          v-model="inputText"
          placeholder="输入你的问题..."
          @keyup.enter="sendMessage"
        />
        <el-button type="primary" @click="sendMessage">发送</el-button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onBeforeUnmount } from "vue";
import { BubbleList } from "vue-element-plus-x"; // 按需引入
import { askAI } from "@/utils/api";

// 聊天消息数组
const bubbleList = ref([
  {
    content: "你好，有什么可以帮到你？",
    placement: "start",
    avatar: "",
  },
]);

const inputText = ref("");

const bubbleListRef = ref(null);
const minimized = ref(false);
const visible = ref(true);

let sessionId = null;
let currentStreamingIndex = -1;

function handleWindowMessage(e) {
  if (!e?.data) return;
  const d = e.data;

  // toggle from page button
  if (d && d.type === "WXT_CHAT_TOGGLE") {
    visible.value = true;
    return;
  }

  // AI stream events forwarded by content script
  if (!d.type) return;
  if (d.type === "AI_STREAM") {
    const { sessionId: sid, chunk } = d.payload || {};
    if (sid !== sessionId) return;
    if (currentStreamingIndex === -1) {
      bubbleList.value.push({
        content: chunk || "",
        placement: "start",
        loading: true,
      });
      currentStreamingIndex = bubbleList.value.length - 1;
    } else {
      bubbleList.value[currentStreamingIndex].content += chunk || "";
    }
    bubbleListRef.value?.scrollToBottom?.();
  } else if (d.type === "AI_REPLY") {
    const { sessionId: sid, result } = d.payload || {};
    if (sid !== sessionId) return;
    if (currentStreamingIndex === -1) {
      bubbleList.value.push({
        content: typeof result === "string" ? result : JSON.stringify(result),
        placement: "start",
      });
    } else {
      bubbleList.value[currentStreamingIndex].loading = false;
      bubbleList.value[currentStreamingIndex].content =
        typeof result === "string" ? result : JSON.stringify(result);
    }
    currentStreamingIndex = -1;
    bubbleListRef.value?.scrollToBottom?.();
  } else if (d.type === "AI_ERROR") {
    const { sessionId: sid, error } = d.payload || {};
    if (sid !== sessionId) return;
    if (currentStreamingIndex === -1) {
      bubbleList.value.push({ content: `Error: ${error}`, placement: "start" });
    } else {
      bubbleList.value[currentStreamingIndex].loading = false;
      bubbleList.value[currentStreamingIndex].content = `Error: ${error}`;
    }
    currentStreamingIndex = -1;
    bubbleListRef.value?.scrollToBottom?.();
  }
}

onMounted(() => {
  window.addEventListener("message", handleWindowMessage);
  // init session id
  sessionId = `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
});

onBeforeUnmount(() => {
  window.removeEventListener("message", handleWindowMessage);
});

// 发送消息
async function sendMessage() {
  const text = inputText.value.trim();
  if (!text) return;

  // 用户气泡
  bubbleList.value.push({ content: text, placement: "end", avatar: "" });
  inputText.value = "";
  bubbleListRef.value?.scrollToBottom?.();

  // 添加“AI 思考中”占位（会被流式更新替换）
  bubbleList.value.push({ content: "", placement: "start", loading: true });
  currentStreamingIndex = bubbleList.value.length - 1;

  try {
    await askAI(sessionId, { prompt: text, stream: true });
  } catch (err) {
    if (currentStreamingIndex !== -1) {
      bubbleList.value[currentStreamingIndex].loading = false;
      bubbleList.value[currentStreamingIndex].content = `请求失败: ${
        err?.message || String(err)
      }`;
      currentStreamingIndex = -1;
    }
  }
}

function close() {
  visible.value = false;
}
</script>

<style scoped>
.chat-container {
  display: flex;
  flex-direction: column;
  width: 360px;
  max-height: 90vh;
  background: #fff;
  border-radius: 8px;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.12);
}

.input-area {
  display: flex;
  gap: 8px;
  margin-top: 8px;
}

.panel-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 12px;
  background: #fafafa;
  border-bottom: 1px solid #eee;
}

.panel-header .title {
  font-weight: 600;
}

.panel-header .actions {
  display: flex;
  gap: 8px;
}

.min-btn,
.close-btn {
  cursor: pointer;
  border: none;
  background: transparent;
  padding: 4px 8px;
}

.panel-body {
  padding: 12px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.minimized .panel-body {
  display: none;
}
</style>
