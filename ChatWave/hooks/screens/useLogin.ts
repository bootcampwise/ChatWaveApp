import { useAppDispatch, useAppSelector } from "@/hooks/redux";
import { doLogin } from "@/store/slices/authSlice";
import { useRouter } from "expo-router";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";

const loginSchema = z.object({
  email: z.string().email("Enter a valid email"),
  password: z.string().min(6, "Password must contain at least 6 characters"),
});

type LoginFormValues = z.infer<typeof loginSchema>;

export const useLogin = () => {
  const { control, handleSubmit } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    mode: "onChange",
  });

  const { isLoading, errorMessage } = useAppSelector((state) => state.auth);
  const dispatch = useAppDispatch();
  const router = useRouter();

  const onSubmit = async (loginData: LoginFormValues) => {
    const result = await dispatch(doLogin(loginData)).unwrap();
    if (doLogin.fulfilled.match(result)) {
      router.replace("/(dashboard)/contacts");
    }
  };

  return {
    control,
    handleSubmit,
    isLoading,
    errorMessage,
    onSubmit,
  };
};

