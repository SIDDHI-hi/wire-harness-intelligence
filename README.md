The Overall Workflow (The Logic)
Here is the step-by-step flow of how data will move through your system:

Upload: User uploads a .pdf or .png via the Frontend dashboard.

Transmission: Frontend sends the file to the Backend via an API.

AI Extraction: The Backend converts PDFs to images, runs an AI vision model (like YOLO) to find connectors/lines, and uses OCR to read text.

Data Structuring: The Backend formats this extracted data into a structured JSON "Netlist".

Dashboard Display: Backend sends the JSON back to the Frontend. The Frontend populates a clean, readable table.

Action 1 (Export): User clicks "Export". The Frontend converts the JSON to a .csv or formatted text file and downloads it for CAD software.

Action 2 (AR Viz): User clicks "View in AR". The Frontend loads a pre-generated 3D model (.glb or .gltf file) linked to that netlist and triggers the device's camera to place it on a physical surface (like the wooden table).