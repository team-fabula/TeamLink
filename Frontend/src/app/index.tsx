import { Redirect } from 'expo-router';

// Everyone starts at sign in for now. Logged-in users will get their own home page later.
export default function Index() {
  return <Redirect href="/login" />;
}
