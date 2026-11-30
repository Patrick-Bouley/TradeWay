import { useRouter } from "expo-router";
import { Text, View } from "react-native";

export default function Home() {
  const router = useRouter();

  return (
   <View>
    <Text>Temp Home Page</Text>
   </View>
  );
}