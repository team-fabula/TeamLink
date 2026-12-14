import { useRouter } from 'expo-router';
import { useState } from 'react';

import { login } from '@/api/auth';
import { Button } from '@/components/Button';
import { FormError } from '@/components/FormError';
import { TextField } from '@/components/TextField';
import { AuthLayout } from '@/features/auth/AuthLayout';
import { toFormErrors, type FormErrors } from '@/features/auth/errors';
import { validateLogin } from '@/features/auth/validation';

export default function Login() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<FormErrors>({ fields: {} });
  const [loading, setLoading] = useState(false);

  async function submit() {
    if (loading) return; // pressing Enter in a field bypasses the disabled button

    // Check locally first, so obvious mistakes do not cost a request.
    const fields = validateLogin(email, password);
    if (Object.keys(fields).length > 0) {
      setErrors({ fields });
      return;
    }

    setErrors({ fields: {} });
    setLoading(true);
    try {
      await login(email.trim(), password);
      router.replace('/messaging');
    } catch (error) {
      setErrors(toFormErrors(error));
      setLoading(false);
    }
  }

  return (
    <AuthLayout
      mode="login"
      busy={loading}
      title="Welcome back"
      subtitle="Sign in to continue to your team."
    >
      <TextField
        label="Email"
        placeholder="name@company.com"
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
        returnKeyType="next"
        value={email}
        onChangeText={setEmail}
        error={errors.fields.email}
      />
      <TextField
        label="Password"
        placeholder="Your password"
        secureTextEntry
        autoComplete="current-password"
        returnKeyType="go"
        value={password}
        onChangeText={setPassword}
        onSubmitEditing={submit}
        error={errors.fields.password}
      />
      <FormError message={errors.form} />
      <Button title="Sign in" onPress={submit} loading={loading} />
    </AuthLayout>
  );
}
