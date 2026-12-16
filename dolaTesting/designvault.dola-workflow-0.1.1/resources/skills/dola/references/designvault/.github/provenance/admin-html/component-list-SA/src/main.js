import { createApp } from 'vue'
import PrimeVue from 'primevue/config'
import Tooltip from 'primevue/tooltip'
import 'primeicons/primeicons.css'
import './assets/styles/global.css'
import './assets/styles/primevue-custom.css'
import './assets/styles/backstage.css'
import './style.css'
import App from './App.vue'
import { CustomTheme } from '@/config/primevue'

createApp(App)
  .use(PrimeVue, {
    theme: {
      preset: CustomTheme,
      options: {
        darkModeSelector: false,
      },
    },
  })
  .directive('tooltip', Tooltip)
  .mount('#app')
