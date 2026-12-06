<script setup>
import Dashboard from './Dashboard.vue';
import { session } from '../api';
</script>
<template><Dashboard v-if="session.user?.role?.toLowerCase() === 'admin'" /></template>
