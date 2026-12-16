
// ========================================
// 01. Teachable Machine 모델 주소
// ========================================

const MODEL_URL = "https://teachablemachine.withgoogle.com/models/RMA25HS28N/";

let model = null;
let webcam = null;
let running = false;
let busy = false;
let animationId = null;


// ========================================
// 02. HTML 요소 가져오기
// ========================================

const startBtn = document.querySelector("#startBtn");
const stopBtn = document.querySelector("#stopBtn");
const resetBtn = document.querySelector("#resetBtn");

const imageUpload = document.querySelector("#imageUpload");
const uploadedImage = document.querySelector("#uploadedImage");

const cameraContainer =
  document.querySelector("#webcam-container");

const cameraPlaceholder =
  document.querySelector("#cameraPlaceholder");

const cameraStatus =
  document.querySelector("#cameraStatus");

const resultTitle =
  document.querySelector("#resultTitle");

const resultDescription =
  document.querySelector("#resultDescription");

const recommendList =
  document.querySelector("#recommendList");

const recommendDescription =
  document.querySelector("#recommendDescription");


// ========================================
// 03. 패션 스타일 데이터
// ========================================

const styleData = {

  STREET: {

    description:
      "자유로운 실루엣과 개성이 돋보이는 스트릿 스타일입니다.",

    looks: [
      {
        title: "OVERSIZED FIT",
        description: "오버핏 후드와 와이드 데님"
      },
      {
        title: "CARGO STYLE",
        description: "카고팬츠와 볼륨감 있는 스니커즈"
      },
      {
        title: "LAYERED LOOK",
        description: "그래픽 티셔츠와 레이어드 아우터"
      }
    ]

  },

  GRUNGE: {

    description:
      "거칠고 자유로운 분위기가 돋보이는 그런지 스타일입니다.",

    looks: [
      {
        title: "DISTRESSED DENIM",
        description: "디스트로이드 데님과 빈티지 티셔츠"
      },
      {
        title: "VINTAGE BLACK",
        description: "워싱 블랙 재킷과 와이드 팬츠"
      },
      {
        title: "ROUGH LAYER",
        description: "체크 셔츠와 레이어드 니트"
      }
    ]

  },

  MINIMAL: {

    description:
      "간결한 디자인과 정제된 실루엣이 돋보이는 미니멀 스타일입니다.",

    looks: [
      {
        title: "MONOCHROME",
        description: "화이트 셔츠와 블랙 슬랙스"
      },
      {
        title: "CLEAN FIT",
        description: "베이직 니트와 스트레이트 팬츠"
      },
      {
        title: "NEUTRAL LOOK",
        description: "그레이와 베이지를 활용한 코디"
      }
    ]

  },

  CLASSIC: {

    description:
      "시간이 지나도 변하지 않는 세련된 클래식 스타일입니다.",

    looks: [
      {
        title: "TAILORED FIT",
        description: "테일러드 블레이저와 슬랙스"
      },
      {
        title: "MODERN CLASSIC",
        description: "옥스퍼드 셔츠와 가죽 로퍼"
      },
      {
        title: "FORMAL LOOK",
        description: "클래식 코트와 정제된 실루엣"
      }
    ]

  }

};


// ========================================
// 04. AI 모델 불러오기
// ========================================


async function loadModel() {

  if (model) return;

  if (!MODEL_URL.startsWith("https://")) {
    throw new Error("모델 주소를 확인해 주세요.");
  }

  if (typeof tf === "undefined" ||
      typeof tmImage === "undefined") {
    throw new Error("AI 라이브러리 연결을 확인해 주세요.");
  }

  resultTitle.textContent = "LOADING...";

  resultDescription.textContent =
    "AI 모델을 불러오는 중입니다.";

  // CPU 방식으로 변경
  await tf.setBackend("cpu");
  await tf.ready();

  const baseURL =
    MODEL_URL.replace(/\/+$/, "") + "/";

  model = await tmImage.load(
    baseURL + "model.json",
    baseURL + "metadata.json"
  );

  resultTitle.textContent = "READY TO SCAN";

  resultDescription.textContent =
    "AI 모델 연결이 완료되었습니다.";

}



// ========================================
// 05. 버튼 상태 변경
// ========================================

function updateButtons() {

  startBtn.disabled = busy || running;
  stopBtn.disabled = busy || !running;
  resetBtn.disabled = busy;
  imageUpload.disabled = busy;

}


// ========================================
// 06. 카메라 상태 표시
// ========================================

function setStatus(text, color) {

  cameraStatus.textContent = text;
  cameraStatus.style.color = color;

}


// ========================================
// 07. 카메라 실행
// ========================================

async function startCamera() {

  if (busy || running) return;

  busy = true;
  updateButtons();

  try {

    stopCamera();

    uploadedImage.hidden = true;

    await loadModel();

    setStatus("CONNECTING", "#c6ff00");

    // 카메라 크기와 좌우 반전 설정
    webcam = new tmImage.Webcam(
      400,
      400,
      true
    );

    await webcam.setup();
    await webcam.play();

    cameraPlaceholder.hidden = true;

    cameraContainer.appendChild(webcam.canvas);

    cameraContainer.classList.add("scanning");

    setStatus("LIVE", "#c6ff00");

    running = true;

    await cameraLoop();

  } catch (error) {

    stopCamera();

    setStatus("ERROR", "#ff5555");

    resultTitle.textContent = "ERROR";

    resultDescription.textContent =
      error.message || "카메라 실행에 실패했습니다.";

    console.error(error);

  } finally {

    busy = false;
    updateButtons();

  }

}


// ========================================
// 08. 실시간 카메라 분석
// ========================================

async function cameraLoop() {

  if (!running || !webcam) return;

  const currentWebcam = webcam;

  try {

    currentWebcam.update();

    const prediction =
      await model.predict(currentWebcam.canvas);

    // 분석 도중 카메라가 종료된 경우
    if (!running || webcam !== currentWebcam) {
      return;
    }

    showResult(prediction);

    animationId =
      requestAnimationFrame(cameraLoop);

  } catch (error) {

    stopCamera();

    setStatus("ERROR", "#ff5555");

    resultDescription.textContent =
      "이미지 분석 중 오류가 발생했습니다.";

    console.error(error);

  }

}

function stopCamera() {

  running = false;

  if (animationId !== null) {
    cancelAnimationFrame(animationId);
    animationId = null;
  }

  if (webcam) {

    try {
      webcam.stop();
    } catch (error) {
      console.warn("카메라 초기화 전 종료:", error);
    }

    if (webcam.canvas) {
      webcam.canvas.remove();
    }

    webcam = null;

  }

  cameraContainer.classList.remove("scanning");

  cameraPlaceholder.hidden = !uploadedImage.hidden;

  setStatus("OFFLINE", "#999999");

  updateButtons();

}


// ========================================
// 09. 카메라 종료
// ========================================



// ========================================
// 10. 사진 업로드 및 AI 분석
// ========================================

imageUpload.addEventListener("change", async function () {

  const file = imageUpload.files[0];

  if (!file || busy) return;

  if (!file.type.startsWith("image/")) {

    alert("이미지 파일을 선택해 주세요.");
    imageUpload.value = "";
    return;

  }

  busy = true;
  updateButtons();

  let imageURL = null;

  try {

    stopCamera();

    await loadModel();

    imageURL = URL.createObjectURL(file);

    uploadedImage.src = imageURL;

    await uploadedImage.decode();

    uploadedImage.hidden = false;
    cameraPlaceholder.hidden = true;

    setStatus("ANALYZING", "#c6ff00");

    cameraContainer.classList.add("scanning");

    resultTitle.textContent = "ANALYZING...";

    const prediction =
      await model.predict(uploadedImage);

    showResult(prediction);

    setStatus("COMPLETE", "#c6ff00");

  } catch (error) {

    uploadedImage.hidden = true;
    cameraPlaceholder.hidden = false;

    setStatus("ERROR", "#ff5555");

    resultTitle.textContent = "ERROR";

    resultDescription.textContent =
      error.message || "사진 분석에 실패했습니다.";

    console.error(error);

  } finally {

    cameraContainer.classList.remove("scanning");

    if (imageURL) {
      URL.revokeObjectURL(imageURL);
    }

    imageUpload.value = "";

    busy = false;
    updateButtons();

  }

});


// ========================================
// 11. AI 분석 결과 출력
// ========================================

function showResult(prediction) {

  const styles = [
    "STREET",
    "GRUNGE",
    "MINIMAL",
    "CLASSIC"
  ];

  // 분석 확률 초기화
  const scores = {

    STREET: 0,
    GRUNGE: 0,
    MINIMAL: 0,
    CLASSIC: 0

  };

  // 모델의 분석 결과 가져오기
  prediction.forEach(function (item) {

    const name =
      item.className.trim().toUpperCase();

    if (styles.includes(name)) {

      scores[name] = item.probability;

    }

  });

  // 퍼센트 및 그래프 변경
  styles.forEach(function (name) {

    const percent =
      (scores[name] * 100).toFixed(1);

    const id = name.toLowerCase();

    document.querySelector(
      "#" + id + "Percent"
    ).textContent = percent + "%";

    document.querySelector(
      "#" + id + "Bar"
    ).style.width = percent + "%";

  });

  // 가장 높은 확률의 스타일 찾기
  const bestStyle = styles.reduce(function (a, b) {

    return scores[a] >= scores[b] ? a : b;

  });

  const confidence = scores[bestStyle];

  // 클래스 이름이 다를 경우
  if (confidence === 0) {

    resultTitle.textContent = "CHECK MODEL";

    resultDescription.textContent =
      "모델의 클래스 이름을 확인해 주세요.";

    clearRecommendations();

    return;

  }

  // 확률이 낮으면 재분석 안내
  if (confidence < 0.6) {

    resultTitle.textContent = "NOT SURE";

    resultDescription.textContent =
      "패션 스타일을 명확하게 구분하기 어렵습니다. 옷 전체가 보이도록 다시 촬영해 주세요.";

    clearRecommendations();

    return;

  }

  // 최종 스타일 표시
  resultTitle.textContent = bestStyle;

  resultDescription.textContent =
    styleData[bestStyle].description;

  showRecommendations(bestStyle);

}


// ========================================
// 12. 추천 코디 출력
// ========================================

let lastStyle = "";

function showRecommendations(style) {

  if (lastStyle === style) return;

  lastStyle = style;

  const data = styleData[style];

  recommendDescription.textContent =
    style + " 스타일에 어울리는 추천 코디입니다.";

  recommendList.innerHTML = "";

  data.looks.forEach(function (look, index) {

    const card = document.createElement("article");

    card.className = "recommend-card";

    card.innerHTML = `
      <div class="recommend-image"></div>

      <span>LOOK 0${index + 1}</span>

      <h3>${look.title}</h3>

      <p>${look.description}</p>
    `;

    recommendList.appendChild(card);

  });

}


// ========================================
// 13. 추천 코디 초기화
// ========================================

function clearRecommendations() {

  lastStyle = "";

  recommendDescription.textContent =
    "AI 분석을 완료하면 어울리는 코디를 추천해 드립니다.";

  recommendList.innerHTML = "";

  for (let i = 1; i <= 3; i++) {

    recommendList.innerHTML += `
      <article class="recommend-card">

        <div class="recommend-image"></div>

        <span>LOOK 0${i}</span>

        <h3>YOUR STYLE</h3>

        <p>분석 후 추천 코디가 표시됩니다.</p>

      </article>
    `;

  }

}


// ========================================
// 14. 전체 초기화
// ========================================

function resetAnalysis() {

  if (busy) return;

  stopCamera();

  uploadedImage.hidden = true;
  uploadedImage.removeAttribute("src");

  cameraPlaceholder.hidden = false;

  imageUpload.value = "";

  resultTitle.textContent = "READY TO SCAN";

  resultDescription.textContent =
    "아직 분석된 스타일이 없습니다.";

  const styles = [
    "street",
    "grunge",
    "minimal",
    "classic"
  ];

  styles.forEach(function (style) {

    document.querySelector(
      "#" + style + "Percent"
    ).textContent = "0%";

    document.querySelector(
      "#" + style + "Bar"
    ).style.width = "0%";

  });

  clearRecommendations();

}


// ========================================
// 15. 버튼 클릭 이벤트
// ========================================

startBtn.addEventListener("click", startCamera);

stopBtn.addEventListener("click", stopCamera);

resetBtn.addEventListener("click", resetAnalysis);


// 페이지 종료 시 카메라 해제
window.addEventListener("pagehide", stopCamera);

updateButtons();


(() => {

  const photoToggle = document.getElementById("photoToggle");
  const photoSheet = document.getElementById("photoSheet");

  photoToggle.addEventListener("click", function () {

    const isOpen = photoSheet.classList.toggle("active");

    photoToggle.classList.toggle("active", isOpen);

    photoToggle.setAttribute("aria-expanded", isOpen);

  });

})();


(() => {

  const photoGrid = document.getElementById("photoGrid");
  const photoSheet = document.getElementById("photoSheet");
  const photoToggle = document.getElementById("photoToggle");
  const imageUpload = document.getElementById("imageUpload");

  // 패션 이미지 20장

  
const imageBase = "https://raw.githubusercontent.com/jumyeong2003-debug/Teachable-Machine/main/";

const fashionPhotos = [

  // 스트릿
  imageBase + "street-1.jpg",
  imageBase + "street-2.jpg",
  imageBase + "street-3.jpg",
  imageBase + "street-4.jpg",
  imageBase + "street-5.jpg",

  // 그런지
  imageBase + "grunge-1.jpg",
  imageBase + "grunge-2.jpg",
  imageBase + "grunge-3.jpg",
  imageBase + "grunge-4.jpg",
  imageBase + "grunge-5.jpg",

  // 미니멀
  imageBase + "minimal-1.jpg",
  imageBase + "minimal-2.jpg",
  imageBase + "minimal-3.jpg",
  imageBase + "minimal-4.jpg",
  imageBase + "minimal-5.jpg",

  // 클래식
  imageBase + "classic-1.jpg",
  imageBase + "classic-2.jpg",
  imageBase + "classic-3.jpg",
  imageBase + "classic-4.jpg",
  imageBase + "classic-5.jpg"

];


  // 사진 20장 생성

  fashionPhotos.forEach((src, index) => {

    const button = document.createElement("button");

    button.type = "button";
    button.className = "photo-item";

    const img = document.createElement("img");

    img.src = src;
    img.alt = `패션 이미지 ${index + 1}`;
    img.loading = "lazy";

    button.appendChild(img);

    photoGrid.appendChild(button);

    // 사진 클릭

    button.addEventListener("click", async () => {

      try {

        const response = await fetch(src);

        if (!response.ok) {
          throw new Error("이미지 불러오기 실패");
        }

        const blob = await response.blob();

        const file = new File(
          [blob],
          `fashion-${index + 1}.jpg`,
          { type: "image/jpeg" }
        );

        const transfer = new DataTransfer();

        transfer.items.add(file);

        imageUpload.files = transfer.files;

        // 기존 AI 분석 기능 실행

        imageUpload.dispatchEvent(
          new Event("change", { bubbles: true })
        );

        // 선택한 이미지 표시

        photoGrid.querySelectorAll(".photo-item")
          .forEach(item => {

            item.classList.remove("selected");

          });

        button.classList.add("selected");

        // 선택 시트 자동 닫기

        photoSheet.classList.remove("active");

        photoToggle.classList.remove("active");

        photoToggle.setAttribute("aria-expanded", "false");

      } catch (error) {

        console.error(error);

        alert("이미지 경로를 확인해 주세요.");

      }

    });

  });

})();
