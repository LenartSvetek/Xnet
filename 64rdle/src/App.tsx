
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import './App.css'
import answerWords from './answerWords';
import allWords from './allWords';
import Keyboard from './components/Keyboard';
import { useVirtualizer } from '@tanstack/react-virtual';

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
    
    const [ todaysWords ] = useState<string[]>(() => {
        let wordSet = new Set<string>();
        let words : string[] = [];

        let rnd = RandomInt(seed);
        while(words.length < 64) {
            let word = answerWords[rnd() % answerWords.length];
            if(wordSet.has(word)) continue;

            wordSet.add(word);
            words.push(word);
        }
        console.log(words)

        return words;
    });

    const [history, setHistory] = useState<string[]>(() => localStorage.getItem(`daily_guesses_${seed}`)?.split(',').filter(word => word.length == 5) || []);
    useEffect(() => {
        localStorage.setItem(`daily_guesses_${seed}`, history.join(','));
    }, [history]);

    const [validGuesses, setValidGuesses] = useState<Set<string>>(() => {
        let validGuesses = new Set<string>();
        for(let word of history) {
            if(todaysWords.includes(word)) validGuesses.add(word);
        }

        return validGuesses;
    });

    const gameFinished = useMemo(() => history.length >= 70 || history.length > 0 && validGuesses.size == 64, [history]);


    const submitWord = () => {
        if (word.length != 5) return;
        if (!allWords.has(word)) {
            setWord("");
            return;
        }

        if(todaysWords.includes(word)) {
            let newValidGuess = new Set(validGuesses);
            newValidGuess.add(word);

            setValidGuesses(newValidGuess);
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

    const parentRef = useRef(null);

    const rowVirtualizer = useVirtualizer({
        count: 8,
        getScrollElement: () => parentRef.current,
        estimateSize: () => 2012
    });


    return <main>
        <h1>Wordle</h1>
        <div 
            ref={parentRef}
            className='gametable'>
            <div
                style={{
                    height: `${rowVirtualizer.getTotalSize()}px`,
                    width: `100%`,
                    position: 'relative',
                }}
            >
                {
                rowVirtualizer.getVirtualItems().map((virtualRow) => (
                        <div
                            key={virtualRow.key}
                            data-index={virtualRow.index}
                            id={`tableRow_${virtualRow.key}`}
                            className={`tableRow ${virtualRow.index == 0 && `first` || ``}`}
                            ref={rowVirtualizer.measureElement}
                            style={{
                                display: 'inline-flex',
                                position: 'absolute',
                                top: 0,
                                left: 0,
                                width: `100%`,
                                transform: `translateY(${virtualRow.start || 0}px)`,
                                gap: '5px',
                                justifyContent: 'center',
                                padding: '5px 0px'
                            }}
                        >
                            {
                                [0, 1, 2, 3, 4, 5, 6, 7].map((virtualColumn) => {
                                    let index = (virtualRow.key as number) * 8 + virtualColumn;
                                    if (index >= todaysWords.length) return;
                                    const gameWord = todaysWords[index];

                                    let wordCC: { [key: string]: number } = {}; // todays character counter
                                    for (let char of gameWord) {
                                        wordCC[char] = wordCC[char] && wordCC[char] + 1 || 1;
                                    }

                                    let wasSolved = false;

                                    return <>
                                        <div>
                                            <h2>{index}</h2>
                                            <div className='game'>
                                                {
                                                    Array.from({length: 70}, (_, i) => i).map((i) => {
                                                        let tmpWord;

                                                        if(wasSolved) return null;

                                                        if (i < history.length) {
                                                            tmpWord = history[i];

                                                            let tmpTodaysCC = { ...wordCC };
                                                            for (let j = 0; j < 5; j++) {
                                                                let char = tmpWord[j];
                                                                if (gameWord[j] === char) {
                                                                    let num = (tmpTodaysCC[char] || 0) - 1;
                                                                    tmpTodaysCC[char] = num;
                                                                }
                                                            }

                                                            wasSolved = tmpWord == gameWord;

                                                            return [...tmpWord].map((char, j) => {
                                                                let className = '';
                                                                if (char === gameWord[j]) className = 'correct';
                                                                else if (gameWord.indexOf(char) >= 0 && tmpTodaysCC[char] > 0) className = 'missplaced'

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
                                        </div>
                                    </>
                                })
                            }

                        </div>)
                    )
                }
            </div>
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
                    validGuesses.size == 64 && <h2>Congratulations you won! See you tomorrow</h2> || <h2>Sorry you lost, try again tomorrow!</h2>
                }
            </div>
        }
    </main>
}

export default App
