# V4.4 자세 GIF 교체

- 대상: 발뒤꿈치 슬라이드, 브릿지, 벽 스쿼트. 기존 단순화 구형 관절 모델을 53,514 정점 / 107,024 삼각형의 연속 인체 메시로 교체. 회색 인체, 어두운 반바지와 배경의 시각 스타일을 유지했으나 옆으로 누워 다리 들기의 AI 원본과 동일한 인물 또는 동일한 렌더러는 아님.
- 원본 인체 메시: Form v2.1.0 (blwsk/exercise-animations), MakeHuman graphical assets derivative, CC0-1.0. 고정 커밋 be16cb22c4ceb4ad134894250062fd0782410233. 출처 및 라이선스: https://github.com/blwsk/exercise-animations/blob/be16cb22c4ceb4ad134894250062fd0782410233/THIRD_PARTY_ASSETS.md . 원본 입력: src/character/generated/figure.json 및 figure.bin. 바이너리 SHA-256: abcca3ea712ddadde2a27c1e51a68685d7201d65d4ad49c60c736e7ea1835927. 원본 프로젝트 코드는 복제하지 않고 관절 위치와 소프트웨어 렌더러를 별도 작성함.
- 재현: 해당 고정 커밋의 두 입력 파일을 확보한 후 node tools/generate-mesh-gifs.cjs figure.json figure.bin 실행. 기존 GIF 인코더 재사용. 저장된 GIF와 정지 프레임은 외부 서버 없이 제공.
- 해상도: 발뒤꿈치/브릿지 1024×400, 벽 스쿼트 720×960. 각 반복 GIF 10프레임, 정지 이미지 2장. 모든 GIF를 자체 디코더로 픽셀 단위 비교 검증.
- 모델상 무릎 굴곡: 발뒤꿈치 3~55°, 브릿지 64.4~73°, 벽 스쿼트 0~25°. 6개 고유 자세의 지지점 및 굴곡 범위를 수치 검사함. 실제 개인의 안전 범위, 의료진 검수, 임상 정확성을 보장하지 않음. 통증 없는 범위와 기존 의료진 안내 우선. 벽 스쿼트는 선택 운동 상태 유지.
- 기존 4종의 이미지, 7종의 운동량, 기록 저장 및 타이머 코드를 변경하지 않음. V4.3 원본 GIF 보존. 모바일 기기, 브라우저 시각 회귀 및 독립 의료 검수는 미실시.
