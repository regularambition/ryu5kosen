import './ShowdownField.css';

type RoundOutcome = 'win' | 'lose' | 'draw';

type ChoiceInfoDivProps = {
  iconSrc: string;
  outcome: RoundOutcome;
  isHostDiv: boolean;
};

function ChoiceInfoDiv({ iconSrc, outcome, isHostDiv }: ChoiceInfoDivProps) {
  return (
    <div className="choice-info-div">
      <h6>{outcome}</h6>
      <img
        className={`choice-info-div__image ${isHostDiv ? 'host-choice__image' : 'guest-choice__image'}`}
        src={iconSrc}
        alt=""
        draggable={false}
      />
    </div>
  );
}

export type ShowdownFieldProps = {
  hostChoiceIconSrc: string;
  guestChoiceIconSrc: string;
};

export function ShowdownField({
  hostChoiceIconSrc,
  guestChoiceIconSrc,
}: ShowdownFieldProps) {
  return (
    <>
      <h2>Showdown</h2>
      <div className="all-choice-area">
        <ChoiceInfoDiv
          iconSrc={hostChoiceIconSrc}
          outcome="win"
          isHostDiv={true}
        />
        <ChoiceInfoDiv
          iconSrc={guestChoiceIconSrc}
          outcome="lose"
          isHostDiv={false}
        />
      </div>
      <h6>5秒後に次のラウンドを開始</h6>
    </>
  );
}

export default ShowdownField;
