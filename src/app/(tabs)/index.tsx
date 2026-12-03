import { useRouter } from "expo-router";
import { Button, View } from "react-native";

const Home = () => {
  const router = useRouter();

  return (
    <View style={{ flex: 1, justifyContent: "center" }}>
      <Button title="Test Sign In" onPress={() => router.push("/sign-in")} />
    </View>
  );
};

export default Home;
