<template>
  <footer class="site-footer">
    <div class="page-wrap footer-inner">
      <router-link to="/" class="footer-brand"
        ><span aria-hidden="true">✳</span> brainbusters.</router-link
      ><span
        >A little project by
        <router-link to="/about">Muthukrishnan</router-link></span
      >
      <div>
        <a
          href="https://github.com/muthuspark/javascript-games"
          target="_blank"
          rel="noopener noreferrer"
          >Open source <AppIcon name="external" :size="14" /></a
        ><span>© {{ currentYear }}</span>
      </div>
    </div>
  </footer>
</template>
<script setup>
import AppIcon from "./library/AppIcon.vue";
const currentYear = new Date().getFullYear();
</script>
