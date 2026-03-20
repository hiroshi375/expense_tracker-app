import { generateClient } from "aws-amplify/api";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import { Button, FlatList, Text, View } from "react-native";

const client = generateClient();

const listExpenses = `
query ListExpenses {
  listExpenses {
    items {
      id
      title
      amount
    }
  }
}
`;

export default function HomeScreen() {
  const [expenses, setExpenses] = useState<any[]>([]);

  async function fetchExpenses() {
    try {
      const res: any = await client.graphql({
        query: listExpenses,
      });
      setExpenses(res.data.listExpenses.items);
    } catch (e) {
      console.log(e);
    }
  }

  useEffect(() => {
    fetchExpenses();
  }, []);

  return (
    <View style={{ flex: 1, padding: 20 }}>
      <Button title="レシート撮影" onPress={() => router.push("/camera")} />

      <FlatList
        data={expenses}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <Text>{item.title} : {item.amount}円</Text>
        )}
      />
    </View>
  );
}
