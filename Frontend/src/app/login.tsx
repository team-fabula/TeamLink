import { Button } from '@/components/Button';
import { TextField } from '@/components/TextField';
import { AuthLayout } from '@/features/auth/AuthLayout';

// Layout only for now. The form logic comes next.
export default function Login() {
  return (
    <AuthLayout
      title="Sign in"
      subtitle="Good to see you again."
      footer={{ question: "Don't have an account?", linkText: 'Sign up', href: '/register' }}
    >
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
