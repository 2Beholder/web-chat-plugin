<template>
  <div class="popup">
    <el-form
      :label-position="labelPosition"
      label-width="auto"
      :model="modelConfig"
    >
      <el-form-item label="模型名称" :label-position="itemLabelPosition">
        <el-input v-model="modelConfig.model" />
      </el-form-item>
      <el-form-item label="url" :label-position="itemLabelPosition">
        <el-input v-model="modelConfig.url" />
      </el-form-item>
      <el-form-item label="api-key" :label-position="itemLabelPosition">
        <el-input v-model="modelConfig.apiKey" />
      </el-form-item>
    </el-form>
    <div class="actions">
      <el-button @click="handleCancel">取消</el-button>
      <el-button type="primary" @click="handleConfirm">确定</el-button>
    </div>
  </div>
</template>

<script lang="ts" setup>
import { onMounted, reactive, ref } from "vue";

import type { FormItemProps, FormProps } from "element-plus";

const labelPosition = ref<FormProps["labelPosition"]>("left");
const itemLabelPosition = ref<FormItemProps["labelPosition"]>("");
const STORAGE_KEY = "web-chat-plugin:model-config";

type ModelConfig = {
  model: string;
  url: string;
  apiKey: string;
};
const modelConfig = reactive<ModelConfig>({
  model: "",
  url: "",
  apiKey: "",
});

// Rehydrate saved settings when the popup opens.
const loadStoredConfig = () => {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) {
    return;
  }
  try {
    const parsed = JSON.parse(raw) as Partial<ModelConfig>;
    Object.assign(modelConfig, parsed);
    console.log("模型配置加载成功");
  } catch (error) {
    console.error("模型配置反序列化失败", error);
  }
};

const persistModelConfig = () => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(modelConfig));
};

const closePopup = () => window.close();

const handleConfirm = () => {
  persistModelConfig();
  closePopup();
};

const handleCancel = () => closePopup();

onMounted(loadStoredConfig);
</script>

<style scoped>
.popup {
  width: 300px;
  padding: 20px;
}

.actions {
  margin-top: 20px;
  display: flex;
  justify-content: flex-end;
  gap: 12px;
}
</style>
