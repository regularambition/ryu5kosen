import InBattleScreenLayout from '../../components/layouts/InBattleScreenLayout';

function InBattleScreen() {
  return (
    <InBattleScreenLayout
      left="A"
      right="B"
      topLeft="C1"
      topRight="C2"
      bottomLeft="E1"
      bottomRight="E2"
    >
      D
    </InBattleScreenLayout>
  );
}

export default InBattleScreen;
