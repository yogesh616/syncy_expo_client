// functions.js
import axios from "axios";


const API_URL = 'https://saavn.sumit.co/api'

async function getSongs(artistName, pageNumber = 1) {
  if (!artistName) return [];

  try {
    const { data } = await axios.get(
      `${API_URL}/search/songs?query=${encodeURIComponent(
        artistName
      )}&limit=20&page=${pageNumber}`
    );

    const results = data?.data?.results || [];
    return results;
  } catch (err) {
   // console.log("getSongs error:", err);
    return []; // always return an array
  }
}


let playerSongs = [

{
        "id": "E__uooMp",
        "name": "Mann Mera",
        "type": "",
        "album": {
          "id": "33018663",
          "name": "Table No. 21",
          "url": "https://www.jiosaavn.com/album/table-no.-21/0wUtT6jXNo4_"
        },
        "year": "2025",
        "releaseDate": "2012-12-21",
        "duration": "198",
        "label": "Sony Music / EROS Music",
        "primaryArtists": "Gajendra Verma",
        "primaryArtistsId": "531880",
        "featuredArtists": "",
        "featuredArtistsId": "",
        "explicitContent": 0,
        "playCount": "70536943",
        "language": "hindi",
        "hasLyrics": "false",
        "url": "https://www.jiosaavn.com/song/mann-mera/NTc0RBtfekM",
        "copyright": "(P) 2013 Sony Music Entertainment India Pvt. Ltd. / EROS Music",
        "image": [
          {
            "quality": "50x50",
            "link": "https://c.saavncdn.com/196/Table-No-21-Hindi-2025-20250930143941-50x50.jpg"
          },
          {
            "quality": "150x150",
            "link": "https://c.saavncdn.com/196/Table-No-21-Hindi-2025-20250930143941-150x150.jpg"
          },
          {
            "quality": "500x500",
            "link": "https://c.saavncdn.com/196/Table-No-21-Hindi-2025-20250930143941-500x500.jpg"
          }
        ],
        "downloadUrl": [
          {
            "quality": "12kbps",
            "link": "https://aac.saavncdn.com/196/d2c7bbfceb81b066e0f72e6f78d45c3a_12.mp4"
          },
          {
            "quality": "48kbps",
            "link": "https://aac.saavncdn.com/196/d2c7bbfceb81b066e0f72e6f78d45c3a_48.mp4"
          },
          {
            "quality": "96kbps",
            "link": "https://aac.saavncdn.com/196/d2c7bbfceb81b066e0f72e6f78d45c3a_96.mp4"
          },
          {
            "quality": "160kbps",
            "link": "https://aac.saavncdn.com/196/d2c7bbfceb81b066e0f72e6f78d45c3a_160.mp4"
          },
          {
            "quality": "320kbps",
            "link": "https://aac.saavncdn.com/196/d2c7bbfceb81b066e0f72e6f78d45c3a_320.mp4"
          }
        ]
      },
{
        "id": "uitzykz8",
        "name": "Tere Bina ",
        "type": "",
        "album": {
          "id": "1028969",
          "name": "Guru",
          "url": "https://www.jiosaavn.com/album/guru/edLnn0v--fo_"
        },
        "year": "2006",
        "releaseDate": "2006-09-08",
        "duration": "309",
        "label": "Sony Music Entertainment India Pvt. Ltd.",
        "primaryArtists": "A.R. Rahman, Chinmayi, Murtuza Khan, Qadir Khan",
        "primaryArtistsId": "456269, 1984879, 471573, 479379",
        "featuredArtists": "",
        "featuredArtistsId": "",
        "explicitContent": 0,
        "playCount": "39286779",
        "language": "hindi",
        "hasLyrics": "false",
        "url": "https://www.jiosaavn.com/song/tere-bina%c2%a0/BQEfSw1bTQs",
        "copyright": "(P) 2006 Sony Music Entertainment India Pvt. Ltd.",
        "image": [
          {
            "quality": "50x50",
            "link": "https://c.saavncdn.com/020/Guru-Hindi-2006-20190516131307-50x50.jpg"
          },
          {
            "quality": "150x150",
            "link": "https://c.saavncdn.com/020/Guru-Hindi-2006-20190516131307-150x150.jpg"
          },
          {
            "quality": "500x500",
            "link": "https://c.saavncdn.com/020/Guru-Hindi-2006-20190516131307-500x500.jpg"
          }
        ],
        "downloadUrl": [
          {
            "quality": "12kbps",
            "link": "https://aac.saavncdn.com/020/6ac166981a9551c3ea2a435f938c554e_12.mp4"
          },
          {
            "quality": "48kbps",
            "link": "https://aac.saavncdn.com/020/6ac166981a9551c3ea2a435f938c554e_48.mp4"
          },
          {
            "quality": "96kbps",
            "link": "https://aac.saavncdn.com/020/6ac166981a9551c3ea2a435f938c554e_96.mp4"
          },
          {
            "quality": "160kbps",
            "link": "https://aac.saavncdn.com/020/6ac166981a9551c3ea2a435f938c554e_160.mp4"
          },
          {
            "quality": "320kbps",
            "link": "https://aac.saavncdn.com/020/6ac166981a9551c3ea2a435f938c554e_320.mp4"
          }
        ]
      },

{
        "id": "Nv0F4IsU",
        "name": "Sirra",
        "type": "",
        "album": {
          "id": "63008816",
          "name": "WITHOUT PREJUDICE",
          "url": "https://www.jiosaavn.com/album/without-prejudice/97YAeEZgfjI_"
        },
        "year": "2025",
        "releaseDate": "2025-03-28",
        "duration": "146",
        "label": "Warner Music India",
        "primaryArtists": "Guru Randhawa, Kiran Bajwa, Rony Ajnali",
        "primaryArtistsId": "712878, 11960379, 8452498",
        "featuredArtists": "",
        "featuredArtistsId": "",
        "explicitContent": 0,
        "playCount": "8915686",
        "language": "punjabi",
        "hasLyrics": "false",
        "url": "https://www.jiosaavn.com/song/sirra/Ph5bd0B5RGY",
        "copyright": "℗ 2025 Guru Randhawa under exclusive license to Warner Music India",
        "image": [
          {
            "quality": "50x50",
            "link": "https://c.saavncdn.com/444/WITHOUT-PREJUDICE-Punjabi-2025-20250814163211-50x50.jpg"
          },
          {
            "quality": "150x150",
            "link": "https://c.saavncdn.com/444/WITHOUT-PREJUDICE-Punjabi-2025-20250814163211-150x150.jpg"
          },
          {
            "quality": "500x500",
            "link": "https://c.saavncdn.com/444/WITHOUT-PREJUDICE-Punjabi-2025-20250814163211-500x500.jpg"
          }
        ],
        "downloadUrl": [
          {
            "quality": "12kbps",
            "link": "https://aac.saavncdn.com/444/ecf084df1dae78fa894f31a29b37de19_12.mp4"
          },
          {
            "quality": "48kbps",
            "link": "https://aac.saavncdn.com/444/ecf084df1dae78fa894f31a29b37de19_48.mp4"
          },
          {
            "quality": "96kbps",
            "link": "https://aac.saavncdn.com/444/ecf084df1dae78fa894f31a29b37de19_96.mp4"
          },
          {
            "quality": "160kbps",
            "link": "https://aac.saavncdn.com/444/ecf084df1dae78fa894f31a29b37de19_160.mp4"
          },
          {
            "quality": "320kbps",
            "link": "https://aac.saavncdn.com/444/ecf084df1dae78fa894f31a29b37de19_320.mp4"
          }
        ]
      },
      
]


async function fetchKeys() {
  try {
    const { data } = await axios.get('http://192.168.29.41:3000/keys');
    return data;
  }
  catch (err) {
   // console.log(err)
  }
}

export { API_URL, fetchKeys, getSongs, playerSongs };

