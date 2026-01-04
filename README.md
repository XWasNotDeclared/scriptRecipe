đăng công thức
- recipes.json: bảo AI gen tương tự, CẦN BẮT BUỘC. tempID không liên quan id khi gửi lên BE
- thêm ảnh bìa món tại: media/recipe_image/tempID.jpeg, nếu không thêm thì vào trang chọn ảnh holder, ảnh này sẽ dùng. Ảnh bìa có tên dạng: tempID.jpeg
- step tại media/step_image. có cũng được, không có không sao, có thể vào trang và chọn(hoặc không chọn) dạng : (temp_id)_(stepNumber).jpeg. ví dụ 1_1.jpeg là recipe có tempID 1, step 1
- video: có thể thêm hoặc không, dạng tempID.jpeg

# Cách thêm đơn giản nhất:
- gen và thêm vào list ở recipe.json
- mở trang index.html
- đăng nhập
- thêm video holder, tải lên server
- thêm image holder
- chọn publish all
(ở ảnh có các lựa chọn thay đổi)