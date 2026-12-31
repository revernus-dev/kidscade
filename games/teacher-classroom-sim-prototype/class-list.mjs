export const kids=[
  {
    "id": "minsu",
    "name": "민수"
  },
  {
    "id": "jiwoo",
    "name": "지우"
  },
  {
    "id": "seoyeon",
    "name": "서연"
  },
  {
    "id": "taeho",
    "name": "태호"
  },
  {
    "id": "junho",
    "name": "준호"
  },
  {
    "id": "arin",
    "name": "아린"
  },
  {
    "id": "haeun",
    "name": "하은"
  },
  {
    "id": "doyun",
    "name": "도윤"
  },
  {
    "id": "yuna",
    "name": "유나"
  },
  {
    "id": "jisung",
    "name": "지성"
  },
  {
    "id": "soeun",
    "name": "소은"
  },
  {
    "id": "hyunwoo",
    "name": "현우"
  },
  {
    "id": "sua",
    "name": "수아"
  },
  {
    "id": "eunho",
    "name": "은호"
  },
  {
    "id": "narin",
    "name": "나린"
  }
];
export const SUBJECT_PREFERENCES=Object.freeze({
  minsu:{'수학':'neutral','국어':'dislike','체육':'like','과학':'neutral','미술':'like','컴퓨터':'like'},
  jiwoo:{'수학':'like','국어':'like','체육':'neutral','과학':'like','미술':'neutral','컴퓨터':'neutral'},
  seoyeon:{'수학':'like','국어':'like','체육':'dislike','과학':'neutral','미술':'like','컴퓨터':'neutral'},
  taeho:{'수학':'neutral','국어':'dislike','체육':'like','과학':'dislike','미술':'neutral','컴퓨터':'like'},
  junho:{'수학':'dislike','국어':'neutral','체육':'like','과학':'neutral','미술':'dislike','컴퓨터':'like'},
  arin:{'수학':'like','국어':'neutral','체육':'neutral','과학':'like','미술':'like','컴퓨터':'dislike'},
  haeun:{'수학':'neutral','국어':'like','체육':'dislike','과학':'neutral','미술':'like','컴퓨터':'neutral'},
  doyun:{'수학':'like','국어':'dislike','체육':'like','과학':'neutral','미술':'neutral','컴퓨터':'like'},
  yuna:{'수학':'like','국어':'like','체육':'neutral','과학':'like','미술':'neutral','컴퓨터':'neutral'},
  jisung:{'수학':'dislike','국어':'neutral','체육':'like','과학':'neutral','미술':'like','컴퓨터':'like'},
  soeun:{'수학':'neutral','국어':'like','체육':'like','과학':'neutral','미술':'like','컴퓨터':'dislike'},
  hyunwoo:{'수학':'like','국어':'neutral','체육':'like','과학':'dislike','미술':'neutral','컴퓨터':'like'},
  sua:{'수학':'like','국어':'like','체육':'dislike','과학':'like','미술':'like','컴퓨터':'neutral'},
  eunho:{'수학':'neutral','국어':'dislike','체육':'like','과학':'neutral','미술':'like','컴퓨터':'neutral'},
  narin:{'수학':'neutral','국어':'like','체육':'neutral','과학':'like','미술':'like','컴퓨터':'dislike'}
});

export function preferenceFor(studentId,subject){
  return SUBJECT_PREFERENCES[studentId]?.[subject] || 'neutral';
}
