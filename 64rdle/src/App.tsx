
import { useCallback, useEffect, useMemo, useState } from 'react';
import './App.css'
import answerWords from './answerWords';
import allWords from './allWords';
import Keyboard from './components/Keyboard';

const DATE_SEED = 123;

const getDailySeed = () => {
    let date = new Date();
    let startDate = new Date('03/24/2022');
    let offset = (date.getTimezoneOffset() - startDate.getTimezoneOffset()) * 60000;
    let seed = (DATE_SEED + ((date.getTime() - offset - startDate.getTime()) / (1000 * 3600 * 24))) >> 0;
    return seed < 10 ? 10 : seed;
};

function RandomInt(seed: number) {
    return function () {
        seed = (seed * 1664525 + 1013904223) % 4294967296;
        return seed;
    };
}

function App() {
    const seed = getDailySeed();

    const [word, setWord] = useState<string>('');
    const [todaysWord] = useState<string>(() => {
        let rnd = RandomInt(seed);

        let word: string = answerWords[rnd() % answerWords.length];

        return word;
    });
    const [history, setHistory] = useState<string[]>(() => localStorage.getItem(`daily_guesses_${seed}`)?.split(',').filter(word => word.length == 5) || []);
    useEffect(() => {
        localStorage.setItem(`daily_guesses_${seed}`, history.join(','));
    }, [history]);

    const gameFinished = useMemo(() => history.length >= 6 || history.length > 0 && history[history.length - 1] == todaysWord, [history]);


    const submitWord = () => {
        if (word.length != 5) return;
        if (!allWords.has(word)) {
            setWord("");
            return;
        }

        setHistory([...history, word]);
        setWord("");
    }

    const onWinKeyUp = useCallback((ev: KeyboardEvent) => {
        ev.preventDefault();

        let key = ev.key.toLowerCase();

        if (key === "enter") {
            // We use a "no-op" state update to grab the current value
            setWord(current => {
                submitWord();
                return current;
            });
            return;
        }

        if (key === "backspace") {
            setWord(prev => prev.slice(0, -1));
            return;
        }

        if (key.length === 1 && key.charCodeAt(0) >= 97 && key.charCodeAt(0) <= 122) {
            setWord(prev => (prev.length >= 5 ? prev : prev + key));
        }
    }, [submitWord]); // Only changes if submitWord changes

    useEffect(() => {
        if (!gameFinished)
            window.addEventListener('keyup', onWinKeyUp);
        return () => window.removeEventListener('keyup', onWinKeyUp);
    }, [onWinKeyUp]);

    useEffect(() => {
        if (gameFinished) {
            window.removeEventListener('keyup', onWinKeyUp);
        }
    }, [gameFinished]);

    let todaysCC: { [key: string]: number } = {}; // todays character counter
    for (let char of todaysWord) {
        todaysCC[char] = todaysCC[char] && todaysCC[char] + 1 || 1;
    }

    return <main>
        <h1>Wordle</h1>
        <div className='gametable'>
            {
                [0, 1, 2, 3, 4, 5].map((i) => {
                    let tmpWord;
                    if (i < history.length) {
                        tmpWord = history[i];

                        let tmpTodaysCC = { ...todaysCC };
                        for (let j = 0; j < 5; j++) {
                            let char = tmpWord[j];
                            if (todaysWord[j] === char) {
                                let num = (tmpTodaysCC[char] || 0) - 1;
                                tmpTodaysCC[char] = num;
                            }
                        }

                        return [...tmpWord].map((char, j) => {
                            let className = '';
                            if (char === todaysWord[j]) className = 'correct';
                            else if (todaysWord.indexOf(char) >= 0 && tmpTodaysCC[char] > 0) className = 'missplaced'

                            return <div className={className}>{char}</div>;
                        });
                    }
                    else if (i == history.length) {
                        tmpWord = word;
                        return [...tmpWord, null, null, null, null, null].map((char, j) => {
                            if (j >= 5) return;
                            if (!char) return <div></div>;

                            return <div>{char}</div>;
                        })
                    }

                    return <>
                        <div></div>
                        <div></div>
                        <div></div>
                        <div></div>
                        <div></div>
                    </>;
                })
            }
        </div>
        {
            !gameFinished &&
            <div className={'keyboardcontainer'}>
                <Keyboard
                    onKeyClick={(char) => {
                        if (word.length > 4) return;
                        setWord(word + char);
                    }}
                    onBackspace={() => {
                        setWord(word.substring(0, word.length - 1));
                    }}
                    onEnter={() => submitWord()}
                ></Keyboard>
            </div> ||
            <div>
                {
                    history[history.length - 1] == todaysWord && <h2>Congratulations you won! See you tomorrow</h2> || <h2>Sorry you lost, try again tomorrow!</h2>
                }
            </div>
        }
    </main>
}

export default App
