import App from "./App"
import { AuthScreen } from "./components/Auth/AuthScreen"
import { LandingPage } from "./components/Landing/LandingPage"
import { useHashView } from "./router"
import { LangProvider } from "./i18n"

export default function Root() {
  const view = useHashView()
  const surface = (
    <>
      {view === "login" && <AuthScreen mode="login" />}
      {view === "register" && <AuthScreen mode="register" />}
      {view === "app" && <App />}
      {view === "landing" && <LandingPage />}
    </>
  )
  return <LangProvider>{surface}</LangProvider>
}
