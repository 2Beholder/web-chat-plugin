<template>
  <div class="popup">
    <el-form :label-position="labelPosition" label-width="auto" :model="modelConfig">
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

import { storage } from "wxt/utils/storage";

import type { ModelConfig } from "@/types";

const labelPosition = ref<FormProps["labelPosition"]>("left");
const itemLabelPosition = ref<FormItemProps["labelPosition"]>("");

const modelConfig = reactive<ModelConfig>({
  model: "",
  url: "",
  apiKey: "",
});

// Rehydrate saved settings when the popup opens.
const loadStoredConfig = async () => {
  const settings = await storage.getItem<{
    url?: string;
    apiKey?: string;
    model?: string;
  }>("local:settings");
  if (settings) {
    modelConfig.model = settings.model || "";
    modelConfig.url = settings.url || "";
    modelConfig.apiKey = settings.apiKey || "";
  }
};

const persistModelConfig = async () => {
  if (modelConfig.model && modelConfig.url && modelConfig.apiKey) {
    await storage.setItem("local:settings", {
      model: modelConfig.model,
      url: modelConfig.url,
      apiKey: modelConfig.apiKey,
    });
  }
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
