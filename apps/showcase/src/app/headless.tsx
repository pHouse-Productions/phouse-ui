import { CrewPicker } from "../features/headless/CrewPicker";
import { LiftNotes } from "../features/headless/LiftNotes";
import { SlotSamples } from "../features/headless/SlotSamples";
import { Page, Section } from "../components/Page";

const HeadlessAndSlots = () => (
  <Page
    title="Headless & slots"
    description="Two ways past the theme: keep a component and restyle its parts, or keep only its behavior and draw the rest yourself."
  >
    <Section
      stacked
      title="Slot styles"
      description="Card, Badge, Input and Button. Both sides run the same code. The second passes a styles prop to each one."
    >
      <SlotSamples />
    </Section>

    <Section
      title="useSelect"
      description="A crew board with no pHouse select in it. Focus it and use the arrow keys, Enter and Escape, or open it and type."
    >
      <CrewPicker />
    </Section>

    <Section
      title="useDisclosure"
      description="A fold-out ticket. The hook holds the open state, closes on Escape and links the button to its panel."
    >
      <LiftNotes />
    </Section>
  </Page>
);

export default HeadlessAndSlots;
