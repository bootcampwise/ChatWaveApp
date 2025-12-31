import { useAppDispatch, useAppSelector } from "@/hooks/redux";
import { doRegister } from "@/store/slices/authSlice";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "expo-router";
import { useForm } from "react-hook-form";
import { z } from "zod";

const signupSchema = z
  .object({
    userName: z.string().min(4, "Username must be at least 4 characters"),
    email: z.string().email("Enter a valid email"),
    password: z.string().min(6, "Password must contain at least 6 characters"),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

type SignupValues = z.infer<typeof signupSchema>;

export const useRegister = () => {
  const {
    control,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting, isValid },
  } = useForm<SignupValues>({
    resolver: zodResolver(signupSchema),
    mode: "onChange",
  });

  const { user, isError, isLoading, errorMessage } = useAppSelector(
    (state) => state.auth
  );
  const dispatch = useAppDispatch();
  const router = useRouter();

  const onSubmit = async (registerData: SignupValues) => {
    const result = await dispatch(doRegister(registerData));

    if (doRegister.fulfilled.match(result)) {
      router.replace("/(dashboard)/Messages");
    }
  };

  return {
    control,
    handleSubmit,
    watch,
    errors,
    isSubmitting,
    isValid,
    isLoading,
    errorMessage,
    onSubmit,
  };
};
