const Loader = ({ fullScreen = false, size = 36 }) => (
  <div
    style={{
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      height: fullScreen ? "100%" : "auto",
      padding: fullScreen ? 0 : 20,
    }}
  >
    <div className="spinner" style={{ width: size, height: size }} />
  </div>
);

export default Loader;