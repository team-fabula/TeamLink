import { Button } from '@/components/Button';
import { TextField } from '@/components/TextField';
import { AuthLayout } from '@/features/auth/AuthLayout';

// Layout only for now. The form logic comes next.
export default function Login() {
  return (
    <AuthLayout mode="login" title="Welcome back" subtitle="Sign in to continue to your team.">
      <TextField
        label="Email"
        placeholder="name@company.com"
        keyboardType="email-address"
        autoCapitalize="none"
      />
      <TextField label="Password" placeholder="Your password" secureTextEntry />
      <Button title="Sign in" onPress={() => {}} />
    </AuthLayout>
  );
}
