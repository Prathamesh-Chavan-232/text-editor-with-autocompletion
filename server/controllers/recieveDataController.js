export async function sendDataController(req, res) {
  console.log(req.body);
  const newData = new Input({
    title: req.body.title,
  });
  const data = await newData.save();
  res.json(data);
}
