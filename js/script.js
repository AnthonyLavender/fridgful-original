let deletedItem = null;
let slidesTimer;
let slideIndex;
let recipeTimer;
let recipeIndex;

window.onload = function() {
    // console.log("loaded");
    let metadata = document.querySelectorAll("meta")[0].getAttribute("data-page");
    console.log(metadata);
    
    if(metadata == "index"){
        indexInit();
        showSlides();
        showRecipes();
    }
    else if(metadata == "shopList"){
        shopListInit();
        loadListNames();
    } 
    else if (metadata == "recipeSearch"){
        recipeSearchInit();
    }  
}

// Index js 
function indexInit(){
    document.getElementById("optionsButton").addEventListener("click" , myFunction);

    let slideDots = document.getElementsByClassName("slideDot");
    for(let i=0; i<slideDots.length; i++){
        slideDots[i].addEventListener("click", function(){
            currentSlide(i);
        });
    }

    let recipeDots = document.getElementsByClassName("recipeDot");
    for(let i=0; i<recipeDots.length; i++){
        recipeDots[i].addEventListener("click", function(){
            currentRecipe(i);
        });
    }

}

function showSlides() {
    let slides = document.getElementsByClassName("slides");
    let dots = document.getElementsByClassName("slideDot");
    for (let i = 0; i < slides.length; i++) {
        slides[i].style.display = "none";  
    }
    if (slideIndex < slides.length-1){
        // console.log("plus");
        slideIndex++;
    }
    else {
        slideIndex = 1
    }    
    for (let i = 0; i < dots.length; i++) {
        dots[i].className = dots[i].className.replace(" active", "");
    }
    // console.log(slideIndex);
    slides[slideIndex].style.display = "block";  
    dots[slideIndex].className += " active";
    slidesTimer = setTimeout(showSlides, 4000); // Change image every 2 seconds
}
function currentSlide(n) {
    clearTimeout(slidesTimer);
    slideIndex = n-1;
    showSlides();
}

function showRecipes() {
    let recipes = document.getElementsByClassName("recipeContainer");
    let dots = document.getElementsByClassName("recipeDot");
    for (let i = 0; i < recipes.length; i++) {
        recipes[i].style.display = "none";  
    }
    if (recipeIndex < recipes.length-1){
        recipeIndex++;
    }
    else {
        recipeIndex = 1
    }    
    for (let i = 0; i < dots.length; i++) {
        dots[i].className = dots[i].className.replace(" active", "");
    }
    recipes[recipeIndex].style.display = "block";  
    dots[recipeIndex].className += " active";
    recipeTimer = setTimeout(showRecipes, 5000); // Change image every 2 seconds
}

function currentRecipe(n) {
    clearTimeout(recipeTimer);
    recipeIndex = n-1;
    showRecipes();
}

function myFunction() {
    // console.log("show");
    document.getElementById("myDropdown").classList.toggle("show");
}

// ShopList js 

function shopListInit(){
    document.getElementById("ingredientInput").addEventListener("click", clearInput); 
    document.getElementById("quantityInput").addEventListener("click", clearInput);
    document.getElementById("addButton").addEventListener("click" , addNewShopListItem);
    document.getElementById("clearButton").addEventListener("click", resetAddItemInputs);
    document.getElementById("quantityInput").addEventListener("keydown", validateNumberInput);
    //edit and delete button add event listener for loop  

    let editButtons = document.getElementsByClassName("editButton");
    let deleteButtons = document.getElementsByClassName("deleteButton");

    for(let i=0; i<editButtons.length; i++){
        editButtons[i].addEventListener("click", editShopListItem);
        deleteButtons[i].addEventListener("click", deleteShopListItem);
    }
}

async function loadListNames(){
    const fetchOptions = {
        method: 'GET'
      };
    
    let i = await fetch('/loadList', fetchOptions);
    let json = await i.json();
    let options = '';
    
    console.log(json);
    console.log(JSON.parse(json[0].shoplist_json));
    for (let i = 0; i < json.length; i++) {
    options += '<option value="' + json[i].shoplist_name + '" />';
    }

    let datalist = document.getElementById("shopListDataList");

    datalist.innerHTML = options;

    let test= document.querySelectorAll("option");

    for(let i=0; i< test.length; i++){
        test[i].addEventListener("click", loadList);
    }
    // document.getElementById("currentShopListLabel").addEventListener("change", loadList);
}

async function loadList(event){
    clearShopList();
    console.log("loadList");

    const fetchOptions = {
        method: 'GET'
      };
    
    let data = await fetch('/loadList', fetchOptions);
    let json = await data.json();
    
    console.log(JSON.parse(json[0].shoplist_json));

    let optionsCounter = 0;

    let currentList = document.getElementById("currentShopListLabel").value;

    console.log(currentList);

    for(let i=0;i<json.length;i++){
        if(currentList == json[i].shoplist_name){
            console.log(optionsCounter);
            optionsCounter = i;
        }
    }
    
    for(let i=0; i<JSON.parse(json[optionsCounter].shoplist_json).length;i++){
        console.log(i);
        let jsonList = JSON.parse(json[optionsCounter].shoplist_json)[i];

        console.log(jsonList);

        let listParentElement = document.getElementById("responsive-table");

        let newListItem = document.createElement("li");
        newListItem.setAttribute("class", "table-row");

        let newIngredientCol = document.createElement("div");
        newIngredientCol.setAttribute("class", "col-1");
        newIngredientCol.textContent = jsonList.ingName;

        let newQuantityCol = document.createElement("div");
        newQuantityCol.setAttribute("class", "col-2");
        newQuantityCol.textContent = jsonList.quantity;

        let editImage = document.createElement("IMG");
        editImage.setAttribute("src", "img/edit_symbol.png");
        editImage.setAttribute("class", "editButton");
        editImage.addEventListener("click", editShopListItem);

        let deleteImage = document.createElement("IMG");
        deleteImage.setAttribute("src", "img/delete_symbol.png");
        deleteImage.setAttribute("class", "deleteButton");
        deleteImage.addEventListener("click", deleteShopListItem);

        newListItem.appendChild(newIngredientCol);
        newListItem.appendChild(newQuantityCol);
        newListItem.appendChild(editImage);
        newListItem.appendChild(deleteImage);

        listParentElement.appendChild(newListItem);
    }
}

function clearShopList(){
    let parentEle = document.getElementById("responsive-table");
    let childrenEle = parentEle.querySelectorAll("li");

    for(let i =1; i < childrenEle.length; i++){
        parentEle.removeChild(childrenEle[i]);
    }
}

function clearInput(){
    event.target.value = "";
    event.target.removeEventListener("click", clearInput);
}

function addNewShopListItem(){
    event.preventDefault();
    let ingredientName = document.getElementById("ingredientInput").value;
    let quantityAmount = document.getElementById("quantityInput").value;
    // console.log(ingredientName);
    // console.log(quantityAmount);
    let ingredientValidation = false;
    let quantityValidation = false;

    if(ingredientName != "" && ingredientName != "Please enter here."){
        ingredientValidation = true;
    }

    if(quantityAmount != "" && quantityAmount != "Please enter here."){
        quantityValidation = true;
    }

    // console.log(ingredientValidation);
    // console.log(quantityValidation);

    if(ingredientValidation == true && quantityValidation == true){
        let listParentElement = document.getElementById("responsive-table");

        let newListItem = document.createElement("li");
        newListItem.setAttribute("class", "table-row");
    
        let newIngredientCol = document.createElement("div");
        newIngredientCol.setAttribute("class", "col-1");
        newIngredientCol.textContent = ingredientName;
    
        let newQuantityCol = document.createElement("div");
        newQuantityCol.setAttribute("class", "col-2");
        newQuantityCol.textContent = quantityAmount;

        let editImage = document.createElement("IMG");
        editImage.setAttribute("src", "img/edit_symbol.png");
        editImage.setAttribute("class", "editButton");
        editImage.addEventListener("click", editShopListItem);

        // let editButton = document.createElement("button");
        // editButton.setAttribute("class", "editButton");
        // editButton.textContent = "Edit";
        // editButton.addEventListener("click", editShopListItem);

        let deleteImage = document.createElement("IMG");
        deleteImage.setAttribute("src", "img/delete_symbol.png");
        deleteImage.setAttribute("class", "deleteButton");
        deleteImage.addEventListener("click", deleteShopListItem);

        // let deleteButton = document.createElement("button");
        // deleteButton.setAttribute("class", "deleteButton");
        // deleteButton.textContent = "Delete";
        // deleteButton.addEventListener("click", deleteShopListItem);

    
        newListItem.appendChild(newIngredientCol);
        newListItem.appendChild(newQuantityCol);
        newListItem.appendChild(editImage);
        newListItem.appendChild(deleteImage);
    
        listParentElement.appendChild(newListItem);
    }
    else{
        alert("Please enter your item details to add onto your list");
    }

    resetAddItemInputs();
    updateDbShopList();
}

function resetAddItemInputs(){
    let ingredientInput = document.getElementById("ingredientInput");
    let quantityInput = document.getElementById("quantityInput");
    let repeatOrderInput = document.getElementsByClassName("repeatRadio");

    let addButton = document.getElementById("addButton");
    let addLable = document.getElementsByClassName("shopListTitle")[1];
    let clearButton = document.getElementById("clearButton");
    
    for(let i=0; i<repeatOrderInput.length; i++){
        repeatOrderInput[i].checked = false;
    }

    ingredientInput.value = "Please enter here.";
    quantityInput.value = "Please enter here.";
    addButton.value = "Add";
    addLable.textContent = "Enter new ingredient:"
    clearButton.value = "Clear";

    ingredientInput.addEventListener("click", clearInput); 
    quantityInput.addEventListener("click", clearInput);
}

function validateNumberInput(e){
    let val = event.target.value;
    if (event.key == "Backspace" || !isNaN(event.key)) {}
    else if (isNaN(event.key) && event.key != "Backspace") { event.preventDefault(); console.log("not a number");}
}

function editShopListItem(){
    let editEle = document.querySelectorAll('[data-edit]');
    
    for(let i=0; i<editEle.length; i++){
        editEle[i].setAttribute("data-edit", false);
    }

    let ingredientInput = document.getElementById("ingredientInput");
    let quantityInput = document.getElementById("quantityInput");

    // console.log(event.target);

    let eventEle = event.target;

    let itemDivEles = eventEle.parentNode.querySelectorAll("div"); 
       
    // console.log(itemDivEles);
    eventEle.parentElement.setAttribute("data-edit", true);

    ingredientInput.value = itemDivEles[0].textContent;
    quantityInput.value = itemDivEles[1].textContent;

    let addButton = document.getElementById("addButton");
    addButton.value = "Update";

    let addLable = document.getElementsByClassName("shopListTitle")[1];
    addLable.textContent = "Update Ingredient:";

    let clearButton = document.getElementById("clearButton");
    clearButton.value = "Cancel"

    addButton.removeEventListener("click", addNewShopListItem);
    document.getElementById("ingredientInput").removeEventListener("click", clearInput); 
    document.getElementById("quantityInput").removeEventListener("click", clearInput);
    addButton.addEventListener("click" , updateShopListItem);
    // find button, change text, replace event listener to UpdateItem function
}

function updateShopListItem(){
    // console.log("update");
    let addButton = document.getElementById("addButton");
    let addLable = document.getElementsByClassName("shopListTitle")[1];
    let clearButton = document.getElementById("clearButton");

    let ulElement = document.getElementById("responsive-table");
    let liList = ulElement.querySelectorAll("li");

    let ingredientInput = document.getElementById("ingredientInput");
    let quantityInput = document.getElementById("quantityInput");
    
    for(let i=0; i< liList.length; i++){
        if(liList[i].getAttribute("data-edit") == "true"){
            let edittedItem = liList[i];

            let dataCol = edittedItem.querySelectorAll("div");
            
            dataCol[0].textContent = ingredientInput.value;
            dataCol[1].textContent = quantityInput.value;
            liList[i].setAttribute("data-edit", false);
        }
    }

    resetAddItemInputs();
    addButton.removeEventListener("click", updateShopListItem);
    addButton.addEventListener("click" , addNewShopListItem);
    updateDbShopList();
}

function deleteShopListItem(){
    let eventEle = event.target;
    let parentElement = eventEle.parentNode;

    console.log(eventEle);
    console.log(parentElement);

    parentElement.style.display = "none";

    deletedItem = parentElement;

    updateDbShopList();
}

function undoDelete(){
    deletedItem.style.display = "flex";
}

async function updateDbShopList(){
    const fetchOptions = {
        method: 'GET'
      };
    
    let data = await fetch('/returnListNames', fetchOptions);
    let json = await data.json();
    
    let optionsCounter = 0;

    let currentList = document.getElementById("currentShopListLabel").value;
    
    console.log(json);

    for(let i=0;i<json.length;i++){
        if(currentList == json[i].shoplist_name){
            console.log(optionsCounter);
            optionsCounter = i;
        }
    }
    
    let currentListId = json[optionsCounter].shoplist_id;
    console.log(currentListId);

    let ingNameEles = document.getElementsByClassName("col-1");
    let quantityValueEles = document.getElementsByClassName("col-2");

    let newListData = [];
    let negativeIndex = 1;
    for(let i=1; i <ingNameEles.length; i++){
        if(ingNameEles[i].parentElement.style.display != "none"){
            newListData[i-negativeIndex] = {ingName: ingNameEles[i].textContent, quantity: quantityValueEles[i].textContent, measurement: "NA"};
        }
        else{
            negativeIndex++;
        }
        
    }

    let formattedJSON = {
        listID: currentListId,
        listJSON: newListData
    }

    const updateRequest = {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(formattedJSON)
    }

    fetch('/test', updateRequest);

}

function updateListName(){
    let userInput = document.getElementById("currentShopListLabel").value;

    if(userInput && checkListName(userInput) == true){
        console.log(userInput);
    }
    else{
        console.log("empty");
    }
    // update
}

function checkListName(name){
    let currentNameList = document.querySelectorAll("option");

    for(let i =0; i < currentNameList.length; i++){
        if(name == currentNameList[i].value){
            return false;
        }
    }
    return true;
}

function deleteList(){

}

function createList(){

}

// Recipe Search Script 
function openSidePanel() {
    let openButton = event.target || event.srcElement;
    openButton.style.left = "350px";
    openButton.removeEventListener("click", openSidePanel);
    openButton.addEventListener("click", closeSidePanel);
    openButton.style.transform  = 'rotate(180deg)';
    document.getElementById("searchSidePanel").style.width = "350px";
  }
  
  function closeSidePanel() {
    let openButton = event.target;
    openButton.style.left = "0px";
    openButton.removeEventListener("click", closeSidePanel);
    openButton.addEventListener("click", openSidePanel);
    openButton.style.transform  = 'rotate(360deg)';
    document.getElementById("searchSidePanel").style.width = "0";
  }
  
  function recipeSearchInit(){
    let openButton = document.getElementById("openbtn");
    openButton.addEventListener("click", openSidePanel);
  }
