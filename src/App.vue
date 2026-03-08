<template>
  <n-config-provider :theme-overrides="themeOverrides">
    <n-message-provider>
      <router-view />
    </n-message-provider>
  </n-config-provider>
</template>

<script setup>
const themeOverrides = {
  common: {
    primaryColor: '#2080f0',
    primaryColorHover: '#4098ff',
    primaryColorPressed: '#1060c0',
    primaryColorSuppl: '#2080f0',
  },
};
</script>