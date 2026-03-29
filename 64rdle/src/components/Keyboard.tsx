import styles from './Keyboard.module.css';

export interface IKeyboardProps{
    disabled ?: boolean;
    onKeyClick: (char: string) => void,
    onBackspace: () => void,
    onEnter: () => void,
}

export default function Keyboard(props : IKeyboardProps) {
    const { disabled } = props;

    const keyboardKeys = [..."qwertyuiopasdfghjkl","=","-",..."zxcvbnm","-"];

    const onKeyPress = () => {
        // @ts-ignore
        document.activeElement?.blur();
    }

    return <>
        <div className={styles.keyboard}>
            {
                keyboardKeys.map((key) => {
                    return <>
                    <div className={`${key == "=" && styles.enter || ''}`} >
                        <button 
                            disabled={disabled}
                            onClick={key == "=" && (() => { onKeyPress(); props.onEnter(); }) || key == "-" && (() => { onKeyPress(); props.onBackspace(); }) || (() => { onKeyPress(); props.onKeyClick(key); })}
                        >{key}</button>
                    </div>
                    </>
                })
            }
        </div>
    </>;
}