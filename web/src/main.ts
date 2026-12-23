import { createApp } from 'vue'
import '@fontsource-variable/roboto-flex'
import '@fontsource-variable/jetbrains-mono'
import 'material-symbols/rounded.css'
import './style.css'
import App from './App.vue'
import { syncActiveTheme } from './stores/manager'

syncActiveTheme()

createApp(App).mount('#app')
