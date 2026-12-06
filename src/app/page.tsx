import { Splash } from "./(auth)/_components/splash";

// App entry: the Figma Splash (64:10954) while /overview loads. Signed-out
// visitors never reach this — proxy.ts redirects them to /login first.
export default function RootPage() {
  return <Splash next="/overview" />;
}
