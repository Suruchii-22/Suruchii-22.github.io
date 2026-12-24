// Runs inside the sandbox, on ThreeUI's original 1200 × 1656 drawing grid.
export function drawGame(ctx, time = 2) {
	ctx.fillStyle = "#fffaf0";
	ctx.fillRect(0, 0, 1200, 1656);
	ctx.strokeStyle = "#b79475";
	ctx.lineWidth = 3;
	ctx.strokeRect(42, 42, 1116, 1572);
	ctx.textAlign = "center";
	// Engraved rosette and printer's marks
	ctx.save();
	ctx.translate(600, 315);
	ctx.strokeStyle = "#a2512d";
	for (let i = 0; i < 24; i++) {
		ctx.rotate(Math.PI / 12);
		ctx.beginPath();
		ctx.ellipse(0, 68, 32, 110, 0, 0, Math.PI * 2);
		ctx.stroke();
	}
	ctx.restore();
	ctx.fillStyle = "#9e492b";
	for (const y of [315, 1420]) {
		for (const x of [130, 950]) ctx.fillRect(x, y, 120, 3);
		ctx.fillStyle = "#9e492b";
		for (const x of [120, 1080]) {
			ctx.save();
			ctx.translate(x, y);
			ctx.rotate(Math.PI / 4);
			ctx.fillRect(-10, -10, 20, 20);
			ctx.restore();
		}
	}
	function print(text, x, y, delay, maxWidth) {
		const p =
			1 - Math.pow(1 - Math.min(1, Math.max(0, (time - delay) / 0.59)), 3);
		ctx.globalAlpha = p;
		ctx.fillStyle = "#151311";
		ctx.fillText(text, x, y + 58 * (1 - p), maxWidth);
	}
	ctx.font = '270px "Iowan Old Style", Georgia, serif';
	const name = "Suruchi";
	const width = ctx.measureText(name).width;
	ctx.textAlign = "left";
	for (let i = 0; i < name.length; i++) {
		print(
			name[i],
			600 - width / 2 + ctx.measureText(name.slice(0, i)).width,
			770,
			0.12 + i * 0.07,
			300,
		);
	}
	ctx.textAlign = "center";
	ctx.font = "600 64px Inter, Arial, sans-serif";
	print("Agentic AI & Full-Stack Developer", 600, 929, 0.68, 1060);
	ctx.font = "500 58px Inter, Arial, sans-serif";
	print("Open to Software Engineering,", 600, 1144, 0.89, 1040);
	print("AI/ML and Business Development", 600, 1220, 0.89, 1040);
	print("opportunities.", 600, 1296, 0.89, 1040);
	ctx.globalAlpha = 1;
	for (let i = -6; i <= 6; i++) {
		ctx.fillStyle = i === 0 ? "#a8cf49" : "#ad643b";
		ctx.fillRect(595 + i * 32, 1420 - (i % 2 ? 20 : 38), 10, i % 2 ? 40 : 76);
	}
}
