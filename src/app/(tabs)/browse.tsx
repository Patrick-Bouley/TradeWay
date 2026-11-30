import { StyleSheet, Text, View } from "react-native";

const Browse = () => {
  return (
    <View style={styles.container}>
      <Text>Browse Screen</Text>
    </View>
  );
};

export default Browse;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
});