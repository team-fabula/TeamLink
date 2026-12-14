import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { register, type RegisterInput } from '@/api/auth';
import { Button } from '@/components/Button';
import { FormError } from '@/components/FormError';
import { TextField } from '@/components/TextField';
import { AuthLayout } from '@/features/auth/AuthLayout';
import { toFormErrors, type FormErrors } from '@/features/auth/errors';
import { validateRegister } from '@/features/auth/validation';
import { spacing } from '@/theme';

export default function Register() {
  const router = useRouter();
  const [values, setValues] = useState<RegisterInput>({
    firstName: '',
    lastName: '',
    email: '',
    password: '',
    confirmPassword: '',
  });
  const [errors, setErrors] = useState<FormErrors>({ fields: {} });
  const [loading, setLoading] = useState(false);

  // One handler per input: set('email') returns the onChangeText for the email field.
  const set = (field: keyof RegisterInput) => (value: string) =>
    setValues((previous) => ({ ...previous, [field]: value }));

  async function submit() {
    if (loading) return; // pressing Enter in a field bypasses the disabled button

    const fields = validateRegister(values);
    if (Object.keys(fields).length > 0) {
      setErrors({ fields });
      return;
    }

    setErrors({ fields: {} });
    setLoading(true);
    try {
      await register({
        ...values,
        firstName: values.firstName.trim(),
        lastName: values.lastName.trim(),
        email: values.email.trim(),
      });
      router.replace('/messaging');
    } catch (error) {
      setErrors(toFormErrors(error));
      setLoading(false);
    }
  }

  return (
    <AuthLayout
      mode="register"
      busy={loading}
      title="Create your account"
      subtitle="Join your team on TeamLink."
    >
      <View style={styles.row}>
        <View style={styles.half}>
          <TextField
            label="First name"
            placeholder="Jane"
            autoComplete="name-given"
            returnKeyType="next"
            value={values.firstName}
            onChangeText={set('firstName')}
            error={errors.fields.firstName}
          />
        </View>
        <View style={styles.half}>
          <TextField
            label="Last name"
            placeholder="Doe"
            autoComplete="name-family"
            returnKeyType="next"
            value={values.lastName}
            onChangeText={set('lastName')}
            error={errors.fields.lastName}
          />
        </View>
      </View>
      <TextField
        label="Email"
        placeholder="name@company.com"
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
        returnKeyType="next"
        value={values.email}
        onChangeText={set('email')}
        error={errors.fields.email}
      />
      <TextField
        label="Password"
        placeholder="8+ characters, a letter and a digit"
        secureTextEntry
        autoComplete="new-password"
        returnKeyType="next"
        value={values.password}
        onChangeText={set('password')}
        error={errors.fields.password}
      />
      <TextField
        label="Confirm password"
        placeholder="Repeat your password"
        secureTextEntry
        autoComplete="new-password"
        returnKeyType="go"
        value={values.confirmPassword}
        onChangeText={set('confirmPassword')}
        onSubmitEditing={submit}
        error={errors.fields.confirmPassword}
      />
      <FormError message={errors.form} />
      <Button title="Create account" onPress={submit} loading={loading} />
    </AuthLayout>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: spacing.md },
  half: { flex: 1 },
});
